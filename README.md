# Monorepo

Monorepo != monolith. We use NestJS excelent monorepo structure to allow us to develop libraries and services quickly. However, deployment is done via microservices. Each `app` in the monorepo is a `service` or `pod` in the kubernetes world.

contains:

- backend services (apps)
- reusable common libraries (libs)

## Set up dev env

- Install docker
- Install NodeJS (NVM is an excellet NodeJS version manager). Use node version >= 16.
- Install NestJS CLI
- Obtain `.env.development` and `docker.env` (ask manager for it)
- Put `.env.development` file in the root of the repo, and `docker.env` file in `local-dev-setup` folder
- Run `npm install` from the root of the repo
- Change directory into `local-dev-setup` folder and run `docker compose up`. This will bring up Redis, Redis Commander, Postgres and PgAdmin for local development

## Pg Admin

When you ran docker compose (to set up development environment), it included Pg Admin tool to interact with the Postgres DB

To use PG Admin:

- After running `docker compose up`, go to http://localhost:8070
- Login with the Pg Admin credentials (in development = username: `admin@admin.com` / password `admin`)
- If you do not have a server, click on "Add New Server" &rarr; name the server anything you want &rarr; go to connections tab &rarr; host: `postgres`, port `5432`, username `admin`, password `admin`
- Ensure username and password are similar with `.env.development` file
- Create database `bigbang-stg` (right-click on databases, create database with the default configurations)

## Start the services

- In a new terminal window, from the root of the repo execute command `npm run start:dev bigbang`. This will bring up bigbang microservice and create `bigbangdb`. In development mode it will also create the tables.
- But we now will need to run migrations to create novaBot user. So shut down the process with Control + C
- Run `bigbang:migrations:up:dev`, which will create the novaBot user (which is used to run automated jobs, etc).
- Restart bigbang micro-service. Start other microservices `npm run start:dev <SERVICE_NAME>` (for example `npm run start:dev bigbang`).
