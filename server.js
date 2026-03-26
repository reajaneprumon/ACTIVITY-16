const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const jwt = require("jsonwebtoken");

const app = express();


app.use(cors());
app.use(express.json());


const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "activity16"
});

db.connect((err) => {
    if (err) {
        console.error("Database connection failed:", err);
    } else {
        console.log("MySQL Connected...");
    }
});

const blacklist = [];

function isAuthenticated(req, res, next) {
    const SECRET_KEY = "mnvhjgrchRUYUJHV67097654321";
    const authHeader = req.headers["authorization"];

    if (!authHeader) {
        return res.status(401).json({ message: "No token provided" });
    }


    const token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({ message: "Invalid token format" });
    }


    if (blacklist.includes(token)) {
        return res.status(403).json({ message: "Token is logged out" });
    }

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) {
            return res.status(403).json({ message: "Invalid token" });
        }

        req.user = decoded;
        next();
    });
}

app.post("/api/register", (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
    }

    const sql = "INSERT INTO users (username, password) VALUES (?, ?)";

    db.query(sql, [username, password], (err, result) => {
        if (err) return res.status(500).json(err);

        res.json({
            message: "User registered successfully",
            user_id: result.insertId
        });
    });
});

app.post("/api/login", (req, res) => {
    const SECRET_KEY = "mnvhjgrchRUYUJHV67097654321";
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
    }

    const sql = "SELECT * FROM users WHERE username=? AND password=?";

    db.query(sql, [username, password], (err, result) => {
        if (err) return res.status(500).json(err);

        if (result.length > 0) {
            const user = result[0];

         
            const token = jwt.sign(
                { id: user.id, username: user.username },
                SECRET_KEY,
                { expiresIn: "1h" }
            );

            res.json({
                message: "Login successful",
                token: token
            });

        } else {
            res.status(401).json({ message: "Invalid username or password" });
        }
    });
});

app.post("/api/logout", isAuthenticated, (req, res) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader.split(" ")[1];

    blacklist.push(token);

    res.json({
        message: "Logout successful"
    });
});




app.post("/api/fruits", isAuthenticated,  (req, res) => {
    const { name, price, description } = req.body;

    const sql = "INSERT INTO fruits (name, price, description) VALUES (?, ?, ?)";
    db.query(sql, [name, price, description], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Fruit added" });
    });
});


app.get("/api/fruits", isAuthenticated, (req, res) => {
    db.query("SELECT * FROM fruits", (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

app.get("/api/fruits/:id", isAuthenticated,  (req, res) => {
    const id = req.params.id;

    db.query("SELECT * FROM fruits WHERE id=?", [id], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

app.put("/api/fruits", isAuthenticated, (req, res) => {
    const { id, name, price, description } = req.body;

    const sql = "UPDATE fruits SET name=?, price=?, description=? WHERE id=?";
    db.query(sql, [name, price, description, id], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Fruit updated" });
    });
});

app.delete("/api/fruits", isAuthenticated,  (req, res) => {
    const { id } = req.body;

    db.query("DELETE FROM fruits WHERE id=?", [id], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Fruit deleted" });
    });
});

app.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});
