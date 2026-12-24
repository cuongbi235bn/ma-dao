FROM node:24-bookworm-slim
WORKDIR /game
RUN mkdir /data && chown node:node /data
COPY Ma-Dao.html package.json server.js rooms.js timing.js rules.js catalog.js ./
USER node
ENV HOST=0.0.0.0 PORT=3030 DB_PATH=/data/madao.sqlite COOKIE_SECURE=1
VOLUME ["/data"]
EXPOSE 3030
CMD ["node","server.js"]
