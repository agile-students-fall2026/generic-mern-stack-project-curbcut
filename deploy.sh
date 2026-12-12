# Updates the live CurbCut app. Run it on the droplet: bash deploy.sh

# Get the newest code from GitHub
git pull

# Build a new CurbCut box from the Dockerfile
docker build -t curbcut .

# Remove the old box
docker rm -f curbcut

# Start the new box. Visitors use port 80, and CurbCut listens on 3000 inside the box.
# Uploaded photos are kept in "curbcut-photos", so updates do not delete them.
docker run -d --name curbcut --restart always -p 80:3000 --env-file back-end/.env -v curbcut-photos:/app/back-end/data/report-photos curbcut

# Delete old boxes so the droplet does not run out of space
docker image prune -f
