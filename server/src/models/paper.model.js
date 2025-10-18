module.exports = (sequelize, DataTypes) => {
  const Paper = sequelize.define('Paper', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    paperId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      comment: 'Blockchain paper ID'
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    abstract: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    authors: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Array of co-author details'
    },
    keywords: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: true
    },
    paperHash: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    ipfsCID: {
      type: DataTypes.STRING,
      allowNull: false
    },
    authorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    transactionHash: {
      type: DataTypes.STRING,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('submitted', 'under_review', 'revision_required', 'accepted', 'rejected'),
      defaultValue: 'submitted'
    },
    submittedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'papers',
    timestamps: true,
    indexes: [
      {
        fields: ['paperId']
      },
      {
        fields: ['authorId']
      },
      {
        fields: ['paperHash']
      },
      {
        fields: ['status']
      }
    ]
  });

  return Paper;
};
