# Updates the live CurbCut app. Run it on the droplet: bash deploy.sh
# GitHub runs it with the commit that passed the tests: bash deploy.sh <commit>

# Stop right away if any step fails, so a failed pull or build
# never removes the CurbCut that is already running
set -e

# Get the newest code from GitHub
git fetch origin

# Switch to the commit GitHub tested. Run by hand with no commit, it uses the newest master
if [ -n "$1" ]; then
  git reset --hard "$1"
else
  git reset --hard origin/master
fi

# Build a new CurbCut box from the Dockerfile
docker build -t curbcut .

# Remove the old box. The first deploy has no old box, so only remove it
# if it is there.
if docker container inspect curbcut > /dev/null 2>&1; then
  docker rm -f curbcut
fi

# Start the new box. Visitors use port 80, and CurbCut listens on 3000 inside the box.
# Uploaded photos are kept in "curbcut-photos", so updates do not delete them.
docker run -d --name curbcut --restart always -p 80:3000 --env-file back-end/.env -v curbcut-photos:/app/back-end/data/report-photos curbcut

# Delete old boxes so the droplet does not run out of space
docker image prune -f
