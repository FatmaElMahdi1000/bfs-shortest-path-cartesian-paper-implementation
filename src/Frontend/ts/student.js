
// ==========================================
// STUDENT ACCESS
// ==========================================

export const accessForm =
    document.getElementById("accessForm");

const name = document.getElementById("name");
const email = document.getElementById("email");


accessForm?.addEventListener("submit", async (event) => {

    event.preventDefault();

    // Get input values
    const studentName = name?.value ?? "";
    const studentEmail = email?.value ?? "";

    try {
        const response = await fetch("/api/students/access", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                Name: studentName,
                Email: studentEmail
            }),
        });

        const result = await response.json();

        const accessMessage = document.getElementById("accessMessage");
        if (response.ok) {
            window.location.href = result.redirectTo ?? "learn.html";
        } else if (accessMessage) {
            accessMessage.textContent = result.message ?? "Access denied.";
        }

    } catch {
        const accessMessage = document.getElementById("accessMessage");
        if (accessMessage) accessMessage.textContent = "Unable to connect to the server.";
    }

});


// ==========================================
// PROFESSOR ADDING NEW STUDENTS
// ==========================================

const ProfForm =
    document.getElementById("ProfForm");

const newStudentName =
    document.getElementById("stName");

const newStudentEmail =
    document.getElementById("stEmail");


ProfForm?.addEventListener("submit", async (event) => {

    event.preventDefault();

    const newStudent = newStudentName?.value ?? "";
    const newEmail = newStudentEmail?.value ?? "";

    try {
        const response = await fetch("/api/students/add", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                Name:  newStudent,
                Email: newEmail
            }),
        });

        const result = await response.json();

        const profMessage = document.getElementById("profMessage");
        if (response.ok) {
            if (result.redirectTo) {
                window.location.href = result.redirectTo;
            } else if (profMessage) {
                profMessage.textContent = result.message ?? "Student added.";
            }
        } else if (profMessage) {
            profMessage.textContent = result.message ?? "Could not add student.";
        }

    } catch {
        const profMessage = document.getElementById("profMessage");
        if (profMessage) profMessage.textContent = "Unable to connect to the server.";
    }

});
