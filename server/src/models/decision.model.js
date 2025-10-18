module.exports = (sequelize, DataTypes) => {
  const Decision = sequelize.define('Decision', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    decisionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      comment: 'Blockchain decision ID'
    },
    paperId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'papers',
        key: 'id'
      }
    },
    editorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    decisionCode: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '0: Pending, 1: Accepted, 2: Rejected, 3: Revision Required'
    },
    decisionType: {
      type: DataTypes.ENUM('pending', 'accepted', 'rejected', 'revision_required'),
      allowNull: false
    },
    noteCID: {
      type: DataTypes.STRING,
      allowNull: true
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    transactionHash: {
      type: DataTypes.STRING,
      allowNull: true
    },
    decidedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'decisions',
    timestamps: true,
    indexes: [
      {
        fields: ['decisionId']
      },
      {
        fields: ['paperId']
      },
      {
        fields: ['editorId']
      },
      {
        fields: ['decisionType']
      }
    ]
  });

  return Decision;
};
