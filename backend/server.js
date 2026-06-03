const express = require("express");
const fs = require("fs");
const cors = require("cors");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

const FILE = path.join(__dirname, "data.json");

function init() {
  if (!fs.existsSync(FILE)) {
    fs.writeFileSync(
      FILE,
      JSON.stringify(
        {
          users: [
            { username: "admin", password: "admin123", role: "admin" }
          ],
          leaves: []
        },
        null,
        2
      )
    );
  }
}

function readData() {
  init();
  return JSON.parse(fs.readFileSync(FILE, "utf-8"));
}

function saveData(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

// LOGIN
app.post("/login", (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).send("Missing username or password");
  }

  const data = readData();
  const user = data.users.find(
    (u) => u.username === username && u.password === password
  );

  if (!user) return res.status(401).send("Invalid login");

  res.json({ username: user.username, role: user.role });
});

// CREATE USER
app.post("/create-user", (req, res) => {
  const { username, password, role } = req.body || {};

  if (!username || !password) {
    return res.status(400).send("Missing username or password");
  }

  const data = readData();
  const exists = data.users.find((u) => u.username === username);
  if (exists) return res.status(400).send("User exists");

  data.users.push({
    username,
    password,
    role: role || "employee"
  });

  saveData(data);
  res.send("User created");
});

// SAVE LEAVE
app.post("/leave", (req, res) => {
  const { username, fullDay, halfDay } = req.body || {};

  if (!username || !Array.isArray(fullDay) || !Array.isArray(halfDay)) {
    return res
      .status(400)
      .send("Expected { username, fullDay: string[], halfDay: string[] }");
  }

  const data = readData();

  let record = data.leaves.find((l) => l.employee === username);
  if (record) {
    record.fullDay = [...new Set([...(record.fullDay || []), ...fullDay])];
    record.halfDay = [...new Set([...(record.halfDay || []), ...halfDay])];
  } else {
    record = {
      employee: username,
      fullDay: [...new Set(fullDay)],
      halfDay: [...new Set(halfDay)]
    };
    data.leaves.push(record);
  }

  saveData(data);
  res.send("Saved");
});

// GET ALL LEAVES
app.get("/leaves", (req, res) => {
  const data = readData();
  res.json(Array.isArray(data.leaves) ? data.leaves : []);
});

// GET LEAVES FOR A USER
app.get("/leaves/:username", (req, res) => {
  try {
    const username = req.params.username;

    const data = readData();

    const leaves = Array.isArray(data.leaves)
      ? data.leaves
      : [];

    // return ALL leave records for this user
    const userLeaves = leaves.filter(
      (leave) => leave.employee === username
    );

    return res.json(userLeaves);

  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Failed to fetch user leaves"
    });
  }
});

// GET HOLIDAYS
app.get("/holidays", (req, res) => {
  const data = readData();
  const holidays = Array.isArray(data.holidays) ? data.holidays : [];
  res.json(holidays);
});

// ADD HOLIDAY (admin)
// body: { monthKey: "YYYY-MM", label?: string, dates?: string[] }
// stores: { monthKey, dates: string[] }
app.post("/holidays", (req, res) => {
  const { monthKey, dates } = req.body || {};

  if (!monthKey || typeof monthKey !== 'string') {
    return res.status(400).send('Missing monthKey');
  }
  if (!Array.isArray(dates)) {
    return res.status(400).send('Expected dates as string[]');
  }

  const data = readData();
  const holidays = Array.isArray(data.holidays) ? data.holidays : [];

  const cleanDates = [...new Set(dates.filter((d) => typeof d === 'string' && d))];
  if (cleanDates.length === 0) {
    return res.status(400).send('No valid dates provided');
  }

  const existing = holidays.find((h) => h.monthKey === monthKey);
  if (existing) {
    existing.dates = [...new Set([...(existing.dates || []), ...cleanDates])];
  } else {
    holidays.push({ monthKey, dates: cleanDates });
  }

  data.holidays = holidays;
  saveData(data);

  return res.json({ monthKey, dates: cleanDates });
});

// GET ALL USERS
app.get("/users", (req, res) => {
  const data = readData();
  const users = Array.isArray(data.users) ? data.users : [];
  res.json(users.map(({ username, role }) => ({ username, role })));
});

// UPDATE USER (username change)
app.put("/users/:username", (req, res) => {
  const { username } = req.params || {};
  const { newUsername } = req.body || {};

  if (!username || !newUsername) return res.status(400).send("Missing username/newUsername");

  const data = readData();
  const users = Array.isArray(data.users) ? data.users : [];
  const leaves = Array.isArray(data.leaves) ? data.leaves : [];

  const user = users.find((u) => u.username === username);
  if (!user) return res.status(404).send("User not found");

  const exists = users.find((u) => u.username === newUsername);
  if (exists) return res.status(400).send("Username already exists");

  // Update user
  user.username = newUsername;

  // Update leaves records to match new employee username
  for (const rec of leaves) {
    if (rec.employee === username) rec.employee = newUsername;
  }

  data.users = users;
  data.leaves = leaves;
  saveData(data);

  return res.json({ username: user.username, role: user.role });
});

// UPDATE PASSWORD
app.put("/users/:username/password", (req, res) => {
  const { username } = req.params;
  const { currentPassword, newPassword } = req.body || {};

  if (!currentPassword || !newPassword) return res.status(400).send("Missing currentPassword or newPassword");

  const data = readData();
  const user = data.users.find((u) => u.username === username);
  if (!user) return res.status(404).send("User not found");
  if (user.password !== currentPassword) return res.status(401).send("Current password is incorrect");

  user.password = newPassword;
  saveData(data);
  res.send("Password updated");
});

app.listen(5000, () => {
  console.log("Backend running on port 5000");
});


