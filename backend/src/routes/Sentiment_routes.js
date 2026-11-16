const router = require("express").Router();
const {
  getNegativeFeedback,
  getAllSentiment,
  resolveSprintItems,
} = require("../controllers/sentiment.controller");

router.get("/", getAllSentiment);
router.get("/negative", getNegativeFeedback);
router.patch("/resolve-sprint", resolveSprintItems);

module.exports = router;