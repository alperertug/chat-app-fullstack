const express = require("express");
const app = express();

app.use(express.json());

const path = require("path");
app.use(express.static(path.join(__dirname, "../public")));

app.get("/", (req, res) => {
  res.send("Chat App is working!");
});

module.exports = app;
