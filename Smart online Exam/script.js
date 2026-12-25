const DB = {
    get(key, fallback = []) {
        return JSON.parse(localStorage.getItem(key)) ||
            fallback;
    },
    set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }
};

// Demo admin credentials
const ADMIN_USER = "admin";
const ADMIN_PASS = "admin123";

// Default examination
if (!localStorage.getItem("exams")) {
    DB.set("exams", [{
        id: 1,
        title: "Computer Fundamentals",
        duration: 2,
        questions: [{
                Q: "What is  the brain  of a computer?",
                options: ["RAM", "CPU", "Mouse", "Monitor"],
                answer: 1
            },
            {
                Q: "Which language is used for web structure?",
                options: ["Python", "C++", "HTML", "Java"],
                answer: 2
            },
            {
                Q: "Which is an input device?",
                options: ["Monitor", "Printer", "Keyboard", "Speaker"],
                answer: 2
            },
            {
                Q: "Which memory is temporary?",
                options: ["ROM", "RAM", "Hard Disk", "DVD"],
                answer: 3
            },
            {
                Q: "What does URL stand for?",
                options: ["Uniform Resource Locator",
                    "Universal Record Link",
                    "User Resource Link",
                    "Universal Resource Locator"
                ],
                answer: 1
            }
        ]
    }]);
}


// Registration
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", function(e) {
        e.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;

        let users = DB.get("users");

        if (users.some(u => u.email === email)) {
            document.getElementById("message").textContent = "Email already registered!";
            return;
        }

        users.push({
            name,
            email,
            password
        });
        DB.set("users", users);

        alert("Registration Successful!");
        window.location.href = "login.html";

    });
}


//Student Login
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", function(e) {
        e.preventDefault();

        const email = document.getElementById("loginEmail").value.trim().toLowerCase();

        const password = document.getElementById("loginPassword").value;

        const users = DB.get("users");

        const user = users.find(u => u.email === email && u.password === password);

        if (user) {
            DB.set("currentUser", user);
            window.location.href = "dashboard.html";
        } else {
            document.getElementById("message").textContent = "Invalid email or password!";
        }
    });
}


// Logout
function logout() {
    localStorage.removeItem("currentUser");
    localStorage.removeItem("activeExam");
    window.location.href = "login.html";
}


// Student Dashboard
const examList = document.getElementById("examList");

if (examList) {
    const user = DB.get("currentUser", null);

    if (!user) {
        window.location.href = "login.html";
    } else {
        document.getElementById("welcome").textContent = "Welcome," + user.name;

        const exams = DB.get("exams");

        exams.forEach(exam => {
            const card = document.createElement("div");
            card.className = "exam-card";

            const title = document.createElement("h3");
            title.textContent = exam.title;

            const duration = document.createElement("p");
            duration.textContent = "Duration:" + exam.duration + "minutes";

            const count = document.createElement("p");
            count.textContent = "Questions:" + exam.questions.length;

            const button = document.createElement("button");
            button.textContent = "Start Exam";

            button.addEventListener("click", () => {
                if (!exam.questions.length) {
                    alert("This Exam has no Question yet.");
                    return;
                }

                DB.set("activeExam", {
                    examId: exam.id,
                    startedAt: Date.now()
                });

                window.location.href = "exam.html";
            });

            card.append(title, duration, count, button);
            examList.appendChild(card);
        });

        const history = document.getElementById("history");
        const results = DB.get("results").filter(r => r.email === user.email);

        if (results.length === 0) {
            history.textContent = "No Examination  history yet.";
        }

        results.forEach(r => {
            const p = document.createElement("p");
            p.textContent = r.title + "-" + r.score + "/" + r.total + "-" + r.percentage + "%";
            history.appendChild(p);
        });
    }
}


// Examination
const examForm = document.getElementById("examForm");

if (examForm) {
    const user = DB.get("currentUser", null);
    const active = DB.get("activeExam", null);
    const exams = DB.get("exams");

    const exam = active && exams.find(x => x.id === active.examId);

    if (!user || !exam || !active) {
        alert("Please start an examiination from dashboard.");
        window.location.href = "dashboard.html";
    } else {
        document.getElementById("examTitle").textContent = exam.title;

        const questionArea = document.getElementById("questions");

        exam.questions.forEach((Q, index) => {
            const box = document.createElement("div");
            box.className = "question";

            const heading = document.createElement("h3");
            heading.textContent = (index + 1) + "." + Q.Q;

            box.appendChild(heading);

            Q.options.forEach((option, i) => {
                const label = document.createElement("label");
                const radio = document.createElement("input");

                radio.type = "radio";
                radio.name = "Q" + index;
                radio.value = i;
                radio.required = false;

                label.append(radio, document.createTextNode("" + option));
                box.appendChild(label);

                box.appendChild(document.createElement("br"));
            });

            questionArea.appendChild(box);
        });

        let finished = false;

        function submitExam() {
            if (finished) return;
            finished = true;

            let score = 0;

            exam.questions.forEach((Q, index) => {
                const selected = document.querySelector('input[name="Q' + index + '"]:checked');

                if (selected && Number(selected.value) === Q.answer) {
                    score++;
                }
            });

            const total = exam.questions.length;

            const result = {
                email: user.email,
                name: user.name,
                title: user.title,
                score,
                total,
                percentage: Math.round(score / total * 100),
                date: new Date().toLocaleString()
            };

            const results = DB.get("results");
            results.push(result);
            DB.set("results", results);

            localStorage.removeItem("activeExam");

            window.location.href = "result.html";

        }

        examForm.addEventListener("submit", function(e) {
            e.preventDefault();
            if (confirm("Are you sure you want to submit?")) {
                submitExam();
            } else {
                finished = false;
            }
        });

        let remaining = exam.duration * 60 - Math.floor((Date.now() - active.startedAt) / 1000);

        const timer = document.getElementById("timer");

        function updateTimer() {
            if (finished) return;

            if (remaining <= 0) {
                timer.textContent = "00:00";
                submitExam();
                return;
            }

            const m = Math.floor(remaining / 60);
            const s = remaining % 60;

            timer.textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");

            remaining--;
        }

        updateTimer();
        const interval = setInterval(() => {
            updateTimer();
            if (finished) clearInterval(interval);
        }, 1000);
    }
}


// Result
const resultDetails = document.getElementById("resultDetails");

if (resultDetails) {
    const user = DB.get("currentUser", null);
    const results = DB.get("results");

    if (!user) {
        window.location.href = "login.html";
    } else {
        const result = [...results].reverse().find(r => r.email === user.email);

        if (result) {
            resultDetails.innerHTML = `
            <h2>${escapeHTML(result.title)}</h2>
            <h1>${result.score}/${result.total}</h1>
            <h2>${result.percentage}%</h2>
            <h3>${result.percentage >= 40? "Congratulations! Passed":"Better Luck Next  Time!"}</h3>
            <p>Date:${escapeHTML(result.date)}</p>
            ;`
        } else {
            resultDetails.textContent = "No results found.";
        }
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"`]/g, char => ({
        "&": "&amp;",
        "<": "&It;",
        ">": "&gt;",
        "": "&quot;",
        "`": "&#39;"
    })[char]);
}


// Admin Login
const adminForm = document.getElementById("adminForm");

if (adminForm) {
    adminForm.addEventListener("submit", function(e) {
        e.preventDefault();

        const username = document.getElementById("adminUser").value;
        const password = document.getElementById("adminPass").value;

        if (username === ADMIN_USER && password === ADMIN_PASS) {
            sessionStorage.setItem("adminLoggedIn", "true");
            showAdminPanel();
        } else {
            document.getElementById("adminMessage").textContent = "Invalid admin credentials!";
        }
    });

    if (sessionStorage.getItem("adminLoggedIn") === "true") {
        showAdminPanel();
    }
}

function showAdminPanel() {
    document.getElementById("adminLogin").hidden = true;
    document.getElementById("adminPanel").hidden = false;
    renderAdmin();
}

function adminLogout() {
    sessionStorage.removeItem("adminLoggedIn");
    location.reload();
}


// Add Examination
const addExamForm = document.getElementById("addExamForm");

if (addExamForm) {
    addExamForm.addEventListener("submit", function(e) {
        e.preventDefault();

        if (sessionStorage.getItem("adminLoggedIn") !== "true")
            return;

        const exams = DB.get("exams");

        exams.push({
            id: Date.now(),
            title: document.getElementById("newExamTitle").value.trim(),
            duration: Number(document.getElementById("newDuration").value),
            questions: []
        });

        DB.set("exams", exams);
        addExamForm.reset();
        renderAdmin();

        alert("Exam Created!");
    });
}


// Add Questions
const addQuestionForm = document.getElementById("addQuestionForm");

if (addQuestionForm) {
    addQuestionForm.addEventListener("submit", function(e) {
        e.preventDefault();

        if (sessionStorage.getItem("adminLoggedIn") !== "true")
            return;

        const exams = DB.get("exams");
        const id = Number(document.getElementById("selectExam").value);
        const exam = exams.find(x => x.id === id);

        if (!exam) return;

        exam.questions.push({
            Q: document.getElementById("questionText").value.trim(),
            options: [

                document.getElementById("optionA").value.trim(),

                document.getElementById("optionB").value.trim(),

                document.getElementById("optionC").value.trim(),

                document.getElementById("optionD").value.trim()
            ],
            answer: ["A", "B", "C", "D"].indexOf(
                document.getElementById("correctAnswer").value
            )
        });

        DB.set("exams", exams);
        addQuestionForm.reset();
        renderAdmin();

        alert("Question Added Successfully!");
    });
}


// Admin Dashboard
function renderAdmin() {
    const select = document.getElementById("selectExam");
    const list = document.getElementById("adminExamList");
    const resultList = document.getElementById("adminResults");

    if (!select || !list || !resultList) return;

    const exams = DB.get("exams");

    select.innerHTML = "";
    list.innerHTML = "";
    resultList.innerHTML = "";

    exams.forEach(exam => {
        const option = document.createElement("option");
        option.value = exam.id;
        option.textContent = exam.title;
        select.appendChild(option);

        const card = document.createElement("div");
        card.className = "exam-card";

        const title = document.createElement("h3");
        title.textContent = exam.title;

        const info = document.createElement("p");
        info.textContent = exam.duration + "minutes |" + exam.questions.length + "questions";

        const remove = document.createElement("button");
        rem.textContent = "Delete Exam";

        remove.addEventListener("click", () => {
            if (!confirm("Delete this Exam?")) return;

            DB.set("exams", DB.get("exams").filter(x => x.id !== exam.id));

            renderAdmin();
        });

        card.append(title, info, remove);
        list.appendChild(card);
    });

    DB.get("results").forEach(r => {
        const p = document.createElement("p");
        p, textContent = r.name + "|" + r.title + "|" + r.score + "/" + r.total + "|" + r.percentage + "%";
        resultList.appendChild(p);
    });
}