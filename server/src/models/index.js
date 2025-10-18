const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;

// Import models
db.User = require('./user.model')(sequelize, Sequelize);
db.Paper = require('./paper.model')(sequelize, Sequelize);
db.Review = require('./review.model')(sequelize, Sequelize);
db.Decision = require('./decision.model')(sequelize, Sequelize);

// Define associations
// Paper associations
db.Paper.belongsTo(db.User, { foreignKey: 'authorId', as: 'author' });
db.Paper.hasMany(db.Review, { foreignKey: 'paperId', as: 'reviews' });
db.Paper.hasMany(db.Decision, { foreignKey: 'paperId', as: 'decisions' });

// Review associations
db.Review.belongsTo(db.Paper, { foreignKey: 'paperId', as: 'paper' });
db.Review.belongsTo(db.User, { foreignKey: 'reviewerId', as: 'reviewer' });

// Decision associations
db.Decision.belongsTo(db.Paper, { foreignKey: 'paperId', as: 'paper' });
db.Decision.belongsTo(db.User, { foreignKey: 'editorId', as: 'editor' });

// User associations
db.User.hasMany(db.Paper, { foreignKey: 'authorId', as: 'papers' });
db.User.hasMany(db.Review, { foreignKey: 'reviewerId', as: 'reviews' });
db.User.hasMany(db.Decision, { foreignKey: 'editorId', as: 'decisions' });

module.exports = db;
