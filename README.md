# CurbCut

CurbCut is a mobile web app being developed to help students check accessibility information before traveling around NYU. It brings together building entrance details and community reports about barriers such as blocked ramps, elevator outages, and construction.

## Why do we need CurbCut?

A trip to class involves more than finding a building on a map. Students who need step-free access may also need to locate a particular entrance, find an elevator, or check whether a familiar path is temporarily blocked.

Our motivation comes from the hope that discovering a barrier after arriving can mean retracing a route, asking for assistance, or finding alternatives early on to prevent missing classes. We hope that sharing these observations could help other students prepare before they leave for their classes.

## Product Vision Statement

Our vision is to make campus travel more predictable for students with mobility-related access needs. At its core, anyone should be able to choose the right path to the right location using information that is close to real time.

CurbCut aims to give the NYU community a shared place to find entrance information, review recent barrier reports, and contribute updates. By making access conditions easier to understand, we hope to support greater independence and reduce unexpected obstacles during everyday campus travel.

## Implementation Plan

CurbCut covers selected entrances and floors at Kimmel Center, Bobst Library, Silver Center, Warren Weaver Hall and Tisch Hall. See the [building sources](back-end/data/coverage.md) for scope and limitations.

Our planned capabilities include:

- searching for a supported building
- viewing documented entrance and step-free access information
- browsing recent barrier reports associated with a building or entrance
- submitting a report with a location, barrier, category and description
- searching for a specific barrier that was added and when that barrier was observed and last updated
- contributing follow-up observations when conditions change

Community reports will be identified separately from documented building information. An absence of reports will not be presented as confirmation that a location is accessible.

We do not plan to add automatic route planning although it could be a possible future extension outside the initial scope.

## Core User Journey

1. Users open the home page, which shows the most recently updated reports.
2. They search for a building and are taken to that building's page.
3. The building page shows recent reports of obstacles affecting the entrance the student wants to use.
4. The home page also has a quick way to report a barrier.
5. Users can submit a new observation or update an existing report.

## Project Status

CurbCut is in Sprint 4: deployment. All of the app's data (buildings, entrances and floors, reports and their updates, user accounts and recent searches) is stored in a MongoDB Atlas database. Users sign up and log in with an email and password, and the back end keeps them logged in with a JSON Web Token (JWT).

## Live App

CurbCut is live at http://165.22.41.45. Open it on a phone to use it like a student would.

## Front-end Setup

Install Node.js and npm. This setup was tested with Node.js v26.4.0 and npm v11.17.0.

From the repository root:

```bash
cd front-end
npm ci
npm run dev
```

Open the local URL printed in the terminal. Press Ctrl+C to stop the development server.

To check the code and create a production build, run these from `front-end/`:

```bash
npm run format:check
npm run lint
npm test
npm run build
```

`npm test` runs the front-end tests in `src/`, which end in `.test.jsx`. They draw each screen in a pretend browser and check what it shows.

Run `npm run format` from `front-end/` to apply formatting before running these checks.
The build output is generated in front-end/dist/ and is excluded from version control.

While developing, the front end sends every request that starts with `/api` to the back end on port 3000. Start the back end as well, as described below.

## Back-end Setup

First, copy `back-end/.env.example` to `back-end/.env` and fill in these two values. The real ones are shared in the team's Discord channel. Never commit a `.env` file.

- `MONGODB_URI`: the address of our MongoDB Atlas database.
- `JWT_SECRET`: the secret the back end uses to sign login tokens. Everyone on the team uses the same one.

Then, from the repository root, in a second terminal:

```bash
cd back-end
npm install
npm run dev
```

The terminal prints `Connected to MongoDB`. The back end runs at http://localhost:3000. Open http://localhost:3000/api to check that it is running. Press Ctrl+C to stop it.

If it prints `Could not connect to MongoDB` or `MONGODB_URI is missing`, check the `MONGODB_URI` line in `back-end/.env`. If it prints `JWT_SECRET is missing`, check the `JWT_SECRET` line.

On Windows, if starting the back end fails with `EACCES` on port 3000, Windows has reserved that port. Run `net stop winnat` and then `net start winnat` in a terminal opened as administrator, and start the back end again.

### Filling a new database

For a new, empty development database, run these once from `back-end/` to add building data and a sample report.

```bash
node seedBuildings.js
node seedReports.js
```

Both scripts skip anything that is already in the database, so running them again does not create duplicates.

### Updating existing building coverage

For a previously seeded Atlas database, run `node expandBuildings.js` from `back-end/` to preview changes. Check the target cluster, database name, backup and counts. The original data should need 20 locations and four building activations. Stop if the preview is unexpected.

After review, run `node expandBuildings.js --apply DATABASE_NAME` with the confirmed database name. This requires MongoDB transaction support. It inserts missing locations and changes only the four planned buildings’ availability. Conflicting locations abort the update. Repeat the preview to confirm zero pending changes. Skip the report seed on shared databases.

### Back-end tests

To run the back-end tests and see the code coverage, run this from `back-end/`:

```bash
npm test
```

The tests use their own temporary database, so they do not need a `.env` file and never change the data in MongoDB Atlas. The first run downloads MongoDB for the tests, which can take a minute.

Each developer's routes are in their own file in `back-end/routes/`, and their tests are in `back-end/test/`. The JSON files in `back-end/data/` are used by the seed scripts, building update and tests. The API reads from MongoDB.

## Deployment

The live app runs on a Digital Ocean droplet, which is a rented Linux computer, inside a Docker container. The back end also sends the finished front end, so one address runs the whole app.

Three files do the work:

- `Dockerfile` is the recipe for the container. It builds the front end and sets up the back end.
- `deploy.sh` gets the code from GitHub, builds a new container and swaps it in for the old one. If any step fails, the old container keeps running.
- `.github/workflows/deploy.yml` runs after every merge into `master`. It first runs the front-end lint, tests and build and the back-end tests. Only if they all pass does it log in to the droplet and run `deploy.sh` with the exact commit that was tested. Only one deploy runs at a time.

The workflow needs two repository secrets, under **Settings → Secrets and variables → Actions**: `DROPLET_IP`, the droplet's address, and `DROPLET_SSH_KEY`, a private key whose public half is in the droplet's `~/.ssh/authorized_keys`.

### Setting up a new droplet

Do this once. Create an Ubuntu droplet with at least 1 GB of memory, and allow its IP address in MongoDB Atlas under **Security → Network Access**. Then log in to it with `ssh root@YOUR_DROPLET_IP` and run:

```bash
apt update
apt install -y docker.io git
git clone https://github.com/agile-students-fall2026/generic-mern-stack-project-curbcut.git
cd generic-mern-stack-project-curbcut
nano back-end/.env
```

Paste in the lines from your own `back-end/.env` (`PORT=3000`, `MONGODB_URI` and `JWT_SECRET`), without quotes. Save and close the file, then start the app:

```bash
bash deploy.sh
```

### Updating the live app

Merging a pull request into `master` updates the live app on its own once the tests pass. The **Actions** tab on GitHub shows each deploy. To update it by hand to the newest `master`, log in to the droplet and run:

```bash
cd generic-mern-stack-project-curbcut
bash deploy.sh
```

To check on the app, run `docker ps` to see that the `curbcut` container is up, and `docker logs curbcut` to see what the back end printed.

## UX Design

The app map, wireframes, screen descriptions and a link to the clickable prototype are in [UX-DESIGN.md](./ux-design/UX-DESIGN.md).

## Contributing

Read our [contribution guidelines](./CONTRIBUTING.md) for the development workflow, contribution rules and development environment setup.

## Planned Technology Stack

CurbCut will be a full-stack JavaScript web app built with:

- **React** for the front end
- **Express.js** on **Node.js** for the back end
- **MongoDB** with **Mongoose** for storing buildings, entrances and reports
- **Docker** on a **Digital Ocean** droplet for the live app

Front-end and back-end setup instructions are provided above.

## Repository Structure

```text
curbcut/
├── front-end/       # React front end
├── back-end/        # Express back end
├── ux-design/
│   ├── UX-DESIGN.md # Design links, app map and screen descriptions
│   ├── app-map.png
│   ├── wireframes/ # Individual PNG files for M01–M21
│   ├── wireframes.drawio
│   └── prototype/
├── Dockerfile       # Recipe for the container the live app runs in
├── deploy.sh        # Updates the live app on the droplet
├── README.md
└── CONTRIBUTING.md
```

The repository also contains course automation files (`.automations`, `.github`, `.githooks`), which should not be modified.

## Team

- Abdullah — [Alphaspirit1908](https://github.com/Alphaspirit1908)
- Gillani — [muhammad322](https://github.com/muhammad322)
- Hoang Ngo — [ogngnaoh](https://github.com/ogngnaoh)
- Hudhaifah — [hrehman1](https://github.com/hrehman1)

All team members are developers. The Product Owner and Scrum Master roles rotate every sprint.

## License

See [License](./LICENSE.md) for the project's license terms.
