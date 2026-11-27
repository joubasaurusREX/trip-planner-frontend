const express = require("express");
const app = express();
const port = process.env.PORT;

app.use(express.json());

const authRoute = require("./auth");
const tripRoute = require("./trip");

app.use("/auth", authRoute);
app.use("/trip", tripRoute);

app.get("/", (req, res) => {
  res.send("Hello, Express!");
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
