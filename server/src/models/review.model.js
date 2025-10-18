module.exports = (sequelize, DataTypes) => {
  const Review = sequelize.define('Review', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    reviewId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      comment: 'Blockchain review ID'
    },
    paperId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'papers',
        key: 'id'
      }
    },
    reviewerId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    reviewHash: {
      type: DataTypes.STRING,
      allowNull: false
    },
    ipfsCID: {
      type: DataTypes.STRING,
      allowNull: false
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1,
        max: 5
      }
    },
    recommendation: {
      type: DataTypes.ENUM('accept', 'minor_revision', 'major_revision', 'reject'),
      allowNull: true
    },
    comments: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    transactionHash: {
      type: DataTypes.STRING,
      allowNull: true
    },
    submittedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'reviews',
    timestamps: true,
    indexes: [
      {
        fields: ['reviewId']
      },
      {
        fields: ['paperId']
      },
      {
        fields: ['reviewerId']
      }
    ]
  });

  return Review;
};
