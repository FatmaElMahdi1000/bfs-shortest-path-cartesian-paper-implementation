import express from "express";
import studentRouter from "./Backend/StudentsLogic.ts";
import bfsRouter from "./Backend/pathFinderAI.ts";

const app = express();
const PORT = 3004;

// Middleware
app.use(express.json());

// Serve frontend files (HTML, CSS, compiled JS)
app.use(express.static("public"));

app.use("/src", express.static("src"));

// Register backend routes
app.use("/api/students", studentRouter);
app.use("/api/bfs", bfsRouter);

app.get("/learn", (_req, res) => {
    res.redirect("/src/Frontend/html/learn.html");
});

app.get("/visualization", (_req, res) => {
    res.redirect("/src/Frontend/html/visualization.html");
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});