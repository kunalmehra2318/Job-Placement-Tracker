const Application = require('../models/application');

const fail = (res, err) => {
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  console.log(err);
  res.status(500).json({ message: 'Server error' });
};

exports.getAll = async (req, res) => {
  try {
    res.json(await Application.find({ user: req.user.id }).sort('-appliedDate'));
  } catch (err) { fail(res, err); }
};

exports.create = async (req, res) => {
  try {
    res.status(201).json(await Application.create({ ...req.body, user: req.user.id }));
  } catch (err) { fail(res, err); }
};

exports.update = async (req, res) => {
  try {
    const { user, ...changes } = req.body || {};
    const item = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      changes,
      { returnDocument: 'after', runValidators: true }
    );
    if (!item) return res.status(404).json({ message: 'Not found' });
    res.json(item);
  } catch (err) { fail(res, err); }
};

exports.remove = async (req, res) => {
  try {
    const item = await Application.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!item) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) { fail(res, err); }
};