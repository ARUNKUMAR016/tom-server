const express = require("express");
const Settings = require("../models/settingsModel");
const router = express.Router();

// GET settings (create if not exists)
router.get("/", async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update settings
router.put("/", async (req, res) => {
  try {
    const {
      openingTime,
      closingTime,
      closedDays,
      specialClosedDates,
      isShopOpen,
    } = req.body;

    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }

    if (openingTime !== undefined) settings.openingTime = openingTime;
    if (closingTime !== undefined) settings.closingTime = closingTime;
    if (closedDays !== undefined) settings.closedDays = closedDays;
    if (specialClosedDates !== undefined)
      settings.specialClosedDates = specialClosedDates;
    if (isShopOpen !== undefined) settings.isShopOpen = isShopOpen;

    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
