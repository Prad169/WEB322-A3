require('dotenv').config();
require('pg');
const Sequelize = require('sequelize');

const sequelize = new Sequelize(
  process.env.PGDATABASE,
  process.env.PGUSER,
  process.env.PGPASSWORD,
  {
    host: process.env.PGHOST,
    dialect: "postgres",
    port: 5432,
    dialectOptions: {
      ssl: { rejectUnauthorized: false }
    }
  }
);

const Sector = sequelize.define(
  "Sector",
  {
    id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
    sector_name: Sequelize.STRING
  },
  { createdAt: false, updatedAt: false }
);

const Project = sequelize.define(
  "Project",
  {
    id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
    title: Sequelize.STRING,
    feature_img_url: Sequelize.STRING,
    summary_short: Sequelize.TEXT,
    intro_short: Sequelize.TEXT,
    impact: Sequelize.TEXT,
    original_source_url: Sequelize.STRING,
    sector_id: Sequelize.INTEGER
  },
  { createdAt: false, updatedAt: false }
);

Project.belongsTo(Sector, { foreignKey: "sector_id" });

module.exports.initialize = function () {
  return sequelize.sync();
};

module.exports.getAllProjects = function () {
  return Project.findAll({ include: [Sector] })
    .catch(() => { throw "Unable to retrieve projects"; });
};

module.exports.getProjectById = function (id) {
  return Project.findAll({ where: { id }, include: [Sector] })
    .then(data => {
      if (data.length === 0) throw `Unable to find projectId: ${id}`;
      return data[0];
    });
};

module.exports.getProjectsBySector = function (sector) {
  return Project.findAll({
    include: [Sector],
    where: {
      "$Sector.sector_name$": {
        [Sequelize.Op.iLike]: `%${sector}%`
      }
    }
  })
    .then(data => {
      if (data.length === 0) throw `Unable to find projects for sector: ${sector}`;
      return data;
    });
};

module.exports.getAllSectors = function () {
  return Sector.findAll();
};

module.exports.addProject = function (projectData) {
  return Project.create(projectData)
    .catch(err => { throw err.errors[0].message });
};

module.exports.editProject = function (id, projectData) {
  return Project.update(projectData, { where: { id } })
    .catch(err => { throw err.errors[0].message });
};

module.exports.deleteProject = function (id) {
  return Project.destroy({ where: { id } })
    .then(() => {
      return;
    })
    .catch(err => {
      throw err.errors[0].message;
    });
};