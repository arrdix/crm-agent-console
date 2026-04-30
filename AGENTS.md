<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Local development server

Do not start or serve the web app automatically after completing tasks.
The user will run the dev server manually when needed.

Only start a server if the user explicitly asks for it.
Do not assume `http://localhost:3000/` should be used or left running.
