/********************************************************************************
*  WEB322 – Assignment 03
* 
*  I declare that this assignment is my own work in accordance with Seneca's
*  Academic Integrity Policy:
*  And I just research some style details on the websites provided by the words
* 
*  https://www.senecapolytechnic.ca/about/policies/academic-integrity-policy.html
* 
*  Name: __Aung_Kaung_Satt____ Student ID: __135325249___ Date: _12/04/2025___
*
*  Published URL: ___________________________________________________________
*
********************************************************************************/

const express = require('express');
const projectData = require('./modules/projects');
const clientSessions = require("client-sessions");
require('dotenv').config();

const app = express();
const HTTP_PORT = process.env.PORT || 8080;

app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));

app.use(clientSessions({
    cookieName: "session",             
    secret: process.env.SESSIONSECRET,  
    duration: 24 * 60 * 60 * 1000,      
    activeDuration: 1000 * 60 * 5       
}));

app.use((req, res, next) => {
    res.locals.session = req.session;
    next();
});

function ensureLogin(req, res, next) {
    if (!req.session.user) {
        res.redirect("/login");
    } else {
        next();
    }
}

projectData.initialize()
    .then(() => {
        app.listen(HTTP_PORT, () => {
            console.log(`Server listening on port ${HTTP_PORT}`);
        });
    })
    .catch(err => {
        console.log("Error initializing project data:", err);
    });

app.get('/', (req, res) => 
{
  res.render("home")
});

app.get('/about', (req, res) => 
{
  res.render("about")
})

app.get("/login", (req, res) => {
    res.render("login", {
        errorMessage: "",
        userName: ""
    });
});

app.post("/login", (req, res) => {
    const { userName, password } = req.body;

    if (userName === process.env.ADMINUSER && password === process.env.ADMINPASSWORD) {
        
        req.session.user = {
            userName: process.env.ADMINUSER
        };

        return res.redirect("/solutions/projects");
    }

    res.render("login", {
        errorMessage: "Invalid User Name or Password",
        userName: userName
    });
});

app.get("/logout", (req, res) => {
    req.session.reset();
    res.redirect("/");
});


app.get("/solutions/projects/:id", (req, res) => {
    const id = parseInt(req.params.id);
    projectData.getProjectById(id)
        .then(project => res.render("project", { project }))
        .catch(err => res.status(404).render("404", { message: err }));
});

app.get("/solutions/projects", (req, res) => {
    if (req.query.sector) {
        const sector = req.query.sector;
        projectData.getProjectsBySector(sector)
            .then(projects => {
                if (projects.length > 0) {
                    res.render("projects", { projects });
                } else {
                    res.status(404).render("404", { message: `No projects found for sector: ${sector}` });
                }
            })
            .catch(err => res.status(404).render("404", { message: err }));
    } else {
        projectData.getAllProjects()
            .then(projects => res.render("projects", { projects }))
            .catch(err => res.status(404).render("404", { message: err }));
    }
});

app.get("/solutions/addProject", ensureLogin, (req, res) => {
    projectData.getAllSectors()
        .then(sectors => {
            res.render("addProject", { sectors });
        })
        .catch(err => {
            res.render("500", { message: "Cannot load the sector list :(" });
        });
});

app.post("/solutions/addProject", ensureLogin, (req, res) => {
    projectData.addProject(req.body)
        .then(() => {
            res.redirect("/solutions/projects");
        })
        .catch(err => {
            res.render("500", { message: `I'm sorry, but we have encountered the following error: ${err}` });
        });
});

app.get("/solutions/editProject/:id", ensureLogin, (req, res) => {
    const id = parseInt(req.params.id);

    projectData.getProjectById(id)
        .then(project => {
            projectData.getAllSectors()
                .then(sectors => {
                    res.render("editProject", { project, sectors });
                })
                .catch(err => {
                    res.render("500", { message: "cannot load the sector list." });
                });
        })
        .catch(err => {
            res.status(404).render("404", { message: err });
        });
});

app.post("/solutions/editProject", ensureLogin, (req, res) => {
    const id = req.body.id;

    projectData.editProject(id, req.body)
        .then(() => {
            res.redirect("/solutions/projects");
        })
        .catch(err => {
            res.render("500", { message: `I'm sorry, but we found the following error: ${err}` });
        });
});

app.get("/solutions/deleteProject/:id", ensureLogin, (req, res) => {
    const id = parseInt(req.params.id);

    projectData.deleteProject(id)
        .then(() => {
            res.redirect("/solutions/projects");
        })
        .catch(err => {
            res.render("500", { 
                message: `I'm sorry, but we have encountered the following error: ${err}` 
            });
        });
});

app.use((req, res) => {
    res.status(404).render("404", { message: "I'm sorry, we're unable to find what you're looking for" });
});
