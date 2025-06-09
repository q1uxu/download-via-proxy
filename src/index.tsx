import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { tailwind } from 'hono-tailwind'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { logger } from 'hono/logger'

const app = new Hono()

app.use(logger())
app.use('/tailwind.css', tailwind())

app.get('/', (c) => {
  return c.html(
    <html lang='zh-CN'>
      <head>
        <meta charSet='utf-8' />
        <meta name='viewport' content='width=device-width, initial-scale=1' />
        <link rel='stylesheet' href='/tailwind.css'></link>
      </head>
      <body>
        <main className='flex flex-col justify-center items-center h-screen bg-black text-white'>
          <h1 className='mb-4'>download files via proxy sever</h1>
          <form action='/api/download' className='flex flex-col'>
            <textarea
              name='url'
              className='w-100 h-40 border-2 border-blue-100 hover:border-blue-200'
            ></textarea>
            <button className='px-4 py-2 bg-blue-600 self-center mt-4'>
              submit
            </button>
          </form>
        </main>
      </body>
    </html>,
  )
})

app.get(
  '/api/download',
  zValidator('query', z.object({ url: z.string() })),
  async (ctx) => {
    const query = ctx.req.query()
    const url = query.url
    const response = await fetch(url)
    if (!response.ok) {
      return response
    }
    if (!response.body) {
      return ctx.json({ message: 'No content to download' }, 502)
    }
    const headers: Record<string, string> = {}
    response.headers.forEach((value, key) => {
      headers[key] = value
    })
    const contentDisposition = response.headers.get('Content-Disposition')
    if (!contentDisposition) {
      const urlPath = new URL(url).pathname
      const filename = urlPath.substring(urlPath.lastIndexOf('/') + 1) || url
      headers['Content-Disposition'] = `attachment; filename="${filename}"`
    }
    return ctx.body(response.body, { headers })
  },
)

app.onError((err, c) => {
  console.error(err)
  return c.json({ message: err.message }, 500)
})


serve({
  fetch: app.fetch,
  port: 10001
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})
