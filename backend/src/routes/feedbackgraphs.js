const express = require('express')
const router = express.Router()
const mongoose = require('mongoose')
const SentimentResult = require('../models/Sentimentresult')

const HistoryFeedback = mongoose.model(
  'History_feedback',
  new mongoose.Schema({
    date: String,
    timestamp: Date,
    positive: Number,
    negative: {
      high: Number,
      low: Number,
    },
  }),
  'History_feedback'
)

// --- Route 1: SentimentResult stats (cards, donut, priority bars) ---
router.get('/stats', async (req, res) => {
  try {
    const all = await SentimentResult.find({})
    const total = all.length

    const positiveCount = all.filter((f) => f.sentiment === 'Positive').length
    const negativeCount = all.filter((f) => f.sentiment === 'Negative').length
    const neutralCount = all.filter((f) => f.sentiment === 'Neutral').length

    const highCount = all.filter((f) => f.priority === 'High').length
    const mediumCount = all.filter((f) => f.priority === 'Medium').length
    const lowCount = all.filter((f) => f.priority === 'Low').length

    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ]
    const trendMap = {}

    all.forEach((doc) => {
      const date = new Date(doc.createdAt)
      const monthKey = monthNames[date.getMonth()]
      if (!trendMap[monthKey]) {
        trendMap[monthKey] = {
          month: monthKey,
          positive: 0,
          negative: 0,
          monthIndex: date.getMonth(),
        }
      }
      if (doc.sentiment === 'Positive') trendMap[monthKey].positive += 1
      if (doc.sentiment === 'Negative') trendMap[monthKey].negative += 1
    })

    const sentimentTrend = Object.values(trendMap).sort((a, b) => a.monthIndex - b.monthIndex)

    res.json({
      total,
      sentimentCounts: {
        positive: positiveCount,
        negative: negativeCount,
        neutral: neutralCount,
      },
      sentimentPercentages: {
        positive: total ? Math.round((positiveCount / total) * 100) : 0,
        negative: total ? Math.round((negativeCount / total) * 100) : 0,
        neutral: total ? Math.round((neutralCount / total) * 100) : 0,
      },
      priorityCounts: {
        high: highCount,
        medium: mediumCount,
        low: lowCount,
      },
      sentimentTrend,
    })
  } catch (err) {
    console.error('feedbackgraphs/stats error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// --- Route 2: History_feedback stats (trend graph only) ---
router.get('/history-stats', async (req, res) => {
  try {
    const now = new Date()

    // Include the complete current day in the 30-day window.
    const endOfToday = new Date(now)
    endOfToday.setHours(23, 59, 59, 999)

    const thirtyDaysAgo = new Date(now)
    thirtyDaysAgo.setHours(0, 0, 0, 0)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29)

    // ✅ Fetch ALL records, filter by date in JS (avoids string vs Date mismatch)
    const allRecords = await HistoryFeedback.find({})

    const records = allRecords.filter((r) => {
      const d = r.timestamp ? new Date(r.timestamp) : new Date(r.date)
      return !Number.isNaN(d.getTime()) && d >= thirtyDaysAgo && d <= endOfToday
    })

    let totalPositive = 0
    let totalNegativeHigh = 0
    let totalNegativeLow = 0

    const dayMap = {}
    for (let i = 29; i >= 0; i--) {
      const d = new Date()
      d.setDate(now.getDate() - i)
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      dayMap[label] = { day: label, positive: 0, negative: 0, sortIndex: 29 - i }
    }

    records.forEach((r) => {
      const pos = r.positive || 0
      const negHigh = r.negative?.high || 0
      const negLow = r.negative?.low || 0

      totalPositive += pos
      totalNegativeHigh += negHigh
      totalNegativeLow += negLow

      const dateObj = r.timestamp ? new Date(r.timestamp) : new Date(r.date)
      const label = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

      if (dayMap[label]) {
        dayMap[label].positive += pos
        dayMap[label].negative += negHigh + negLow
      }
    })

    const totalNegative = totalNegativeHigh + totalNegativeLow
    const total = totalPositive + totalNegative

    const sentimentTrend = Object.values(dayMap)
      .sort((a, b) => a.sortIndex - b.sortIndex)
      .map(({ day, positive, negative }) => ({ day, positive, negative }))

    // 👇 Add this temporarily to confirm data is being found
    console.log('Total records found:', allRecords.length)
    console.log('Records in last 30 days:', records.length)
    console.log(
      'Trend sample:',
      sentimentTrend.filter((d) => d.positive > 0 || d.negative > 0)
    )

    res.json({
      total,
      sentimentCounts: { positive: totalPositive, negative: totalNegative, neutral: 0 },
      sentimentPercentages: {
        positive: total ? Math.round((totalPositive / total) * 100) : 0,
        negative: total ? Math.round((totalNegative / total) * 100) : 0,
        neutral: 0,
      },
      priorityCounts: {
        high: totalNegativeHigh,
        medium: totalNegativeLow,
        low: totalPositive,
      },
      sentimentTrend,
    })
  } catch (err) {
    console.error('feedbackgraphs/history-stats error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

router.get('/debug', async (req, res) => {
  const all = await HistoryFeedback.find({})
  res.json({
    count: all.length,
    sample: all.slice(0, 3),
  })
})

module.exports = router
