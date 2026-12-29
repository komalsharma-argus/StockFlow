import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { env } from './config/env.js'
import { originCheck } from './middleware/originCheck.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import authRoutes from './modules/auth/auth.routes.js'
import usersRoutes from './modules/users/users.routes.js'
import tasksRoutes from './modules/tasks/tasks.routes.js'
import dashboardRoutes from './modules/dashboard/dashboard.routes.js'

const app = express()

// On Render the app sits behind a proxy; this makes req.ip the real client IP.
if (env.isProd) app.set('trust proxy', 1)

app.use(helmet())
app.use(cors({ origin: env.frontendUrl, credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser(env.cookieSecret))
app.use(originCheck)

app.get('/health', (req, res) => res.json({ status: 'ok' }))
app.use('/auth', authRoutes)
app.use('/users', usersRoutes)
app.use('/me', tasksRoutes)
app.use('/dashboard', dashboardRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
