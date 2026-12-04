FROM node:alpine AS development

WORKDIR /usr/src/app

COPY package.json ./
COPY pnpm-lock.yaml ./
COPY pnpm-workspace.yaml ./
COPY tsconfig.json tsconfig.json
COPY nest-cli.json nest-cli.json
COPY apps/auth/package.json apps/auth/package.json

RUN npm install -g pnpm

COPY apps/auth apps/auth
COPY libs libs

# means install dependancies in every app in my project , this install is recursive
RUN pnpm install -r 

RUN pnpm run build auth

FROM node:alpine AS production

ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /usr/src/app

COPY package.json ./
COPY pnpm-lock.yaml ./
COPY pnpm-workspace.yaml ./
COPY apps/auth/package.json apps/auth/package.json

RUN npm install -g pnpm

RUN pnpm install

COPY --from=development /usr/src/app/dist ./dist

CMD ["node" , "dist/apps/auth/main.js"]