import { expect } from "chai";
import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import app from "../app.js";
import User from "../models/User.js";

describe("User registration", function () {
  beforeEach(async function () {
    await User.deleteMany({});
  });

  it("registers a user and returns a JWT", async function () {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ email: "  Huzaifa@example.com  ", password: "password123" });

    expect(response.status).to.equal(201);
    expect(response.body.token).to.be.a("string");
    expect(response.body.user.email).to.equal("huzaifa@example.com");

    const decoded = jwt.verify(
      response.body.token,
      process.env.JWT_SECRET || "curbcut-development-secret",
    );
    expect(decoded.email).to.equal("huzaifa@example.com");
    expect(decoded.sub).to.equal(response.body.user.id);
    expect(decoded.iss).to.equal("curbcut");
    expect(decoded.exp - decoded.iat).to.equal(7 * 24 * 60 * 60);

    const savedUser = await User.findOne({
      email: "huzaifa@example.com",
    }).select("+passwordHash");

    expect(savedUser).to.not.equal(null);
    expect(
      await bcrypt.compare("password123", savedUser.passwordHash),
    ).to.equal(true);
  });

  it("rejects an invalid email", async function () {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ email: "not-an-email", password: "password123" });

    expect(response.status).to.equal(400);
    expect(response.body.errors.email).to.equal("Enter a valid email.");
  });

  it("rejects missing email and password fields", async function () {
    const response = await request(app).post("/api/auth/register").send({});

    expect(response.status).to.equal(400);
    expect(response.body.errors.email).to.equal("Enter a valid email.");
    expect(response.body.errors.password).to.equal(
      "Password must be at least 8 characters.",
    );
  });

  it("rejects non-string email and password values", async function () {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ email: 12345, password: ["password123"] });

    expect(response.status).to.equal(400);
    expect(response.body.errors.email).to.equal("Enter a valid email.");
    expect(response.body.errors.password).to.equal(
      "Password must be at least 8 characters.",
    );
  });

  it("rejects a password shorter than 8 characters", async function () {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ email: "user@example.com", password: "short" });

    expect(response.status).to.equal(400);
    expect(response.body.errors.password).to.equal(
      "Password must be at least 8 characters.",
    );
  });

  it("rejects a duplicate email", async function () {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "duplicate@example.com", password: "password123" });

    const response = await request(app)
      .post("/api/auth/register")
      .send({ email: " DUPLICATE@example.com ", password: "password123" });

    expect(response.status).to.equal(409);
    expect(response.body.errors.email).to.equal(
      "An account with this email already exists.",
    );
  });
});

describe("User login", function () {
  beforeEach(async function () {
    await User.deleteMany({});

    await request(app)
      .post("/api/auth/register")
      .send({ email: "login@example.com", password: "password123" });
  });

  it("logs in with a valid email and password", async function () {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: " LOGIN@example.com ", password: "password123" });

    expect(response.status).to.equal(200);
    expect(response.body.token).to.be.a("string");
    expect(response.body.user.email).to.equal("login@example.com");

    const decoded = jwt.verify(
      response.body.token,
      process.env.JWT_SECRET || "curbcut-development-secret",
    );
    expect(decoded.email).to.equal("login@example.com");
    expect(decoded.sub).to.equal(response.body.user.id);
    expect(decoded.iss).to.equal("curbcut");
  });

  it("uses one error message for an unknown email", async function () {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "unknown@example.com", password: "password123" });

    expect(response.status).to.equal(401);
    expect(response.body.error).to.equal("Email or password is incorrect");
  });

  it("uses one error message for a wrong password", async function () {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "login@example.com", password: "wrong-password" });

    expect(response.status).to.equal(401);
    expect(response.body.error).to.equal("Email or password is incorrect");
  });

  it("uses one error message for missing login fields", async function () {
    const response = await request(app).post("/api/auth/login").send({});

    expect(response.status).to.equal(401);
    expect(response.body.error).to.equal("Email or password is incorrect");
  });
});
