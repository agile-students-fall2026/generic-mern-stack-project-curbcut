# The recipe Docker follows to build a box that holds CurbCut

# Start from a small computer that already has Node.js
FROM node:24-slim

# Copy our project into the box
COPY . /app

# Build the website
RUN cd /app/front-end && npm ci && npm run build

# Install the back end's tools
RUN cd /app/back-end && npm install --omit=dev

# Start CurbCut
WORKDIR /app/back-end
CMD ["node", "server.js"]
