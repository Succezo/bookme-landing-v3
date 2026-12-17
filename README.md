# BookMe Landing V3

**A self-hosted platform for booking, landing pages, CRM and commerce.**

[Visit Succezo](https://succezo.com/) · [Quick start](QUICKSTART.md) · [Deployment](DEPLOYMENT.md)

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-frontend-087EA4?logo=react&logoColor=white)
![Express](https://img.shields.io/badge/Express-API-444444?logo=express&logoColor=white)

## Overview

BookMe combines an Express backend and React frontend with tools for customer-facing pages and business operations.

- Landing-page and form management
- Booking, availability and customer workflows
- CRM, messaging and commerce modules
- Optional integrations and deployment configurations

## Quick start

Install Node.js 22 or later and npm 10 or later. From the repository root run

~~~bash
npm ci
cp backend/.env.example backend/.env
~~~

Set a strong `JWT_SECRET` in `backend/.env`, then start each service in its own terminal.

~~~bash
npm --prefix backend start
~~~

~~~bash
npm --prefix frontend run dev
~~~

The backend defaults to port 3001. Open the frontend URL printed by Vite and review the backend console for first-login setup.

## Checks and documentation

~~~bash
npm test
npm --prefix frontend run build
~~~

See the [user manual](USER-MANUAL.md), [API reference](API-REFERENCE.md) and [security guide](SECURITY.md). Optional integrations require configuration.

## License

Proprietary. All rights reserved.
