const Testimonial = require("../models/testimonial");

// GET /testimonials
module.exports.index = async (req, res) => {
  const testimonials = await Testimonial.find({})
    .populate("author", "username")
    .sort({ createdAt: -1 });

  // Check if current user already has a testimonial
  let hasReviewed = false;
  if (req.user) {
    hasReviewed = testimonials.some(
      (t) => t.author && t.author._id.equals(req.user._id)
    );
  }

  res.render("testimonials/index.ejs", { testimonials, hasReviewed });
};

// POST /testimonials
module.exports.create = async (req, res) => {
  // Check if user already submitted a testimonial
  const existing = await Testimonial.findOne({ author: req.user._id });
  if (existing) {
    req.flash("error", "You have already submitted a testimonial. Delete your existing one to submit a new one.");
    return res.redirect("/testimonials");
  }

  const { rating, comment } = req.body;

  if (!rating || !comment || comment.trim().length === 0) {
    req.flash("error", "Please provide a rating and comment.");
    return res.redirect("/testimonials");
  }

  const testimonial = new Testimonial({
    author: req.user._id,
    rating: parseInt(rating),
    comment: comment.trim(),
  });

  await testimonial.save();
  req.flash("success", "🎉 Thank you for your testimonial!");
  res.redirect("/testimonials");
};

// DELETE /testimonials/:id
module.exports.destroy = async (req, res) => {
  const { id } = req.params;
  const testimonial = await Testimonial.findById(id);

  if (!testimonial) {
    req.flash("error", "Testimonial not found.");
    return res.redirect("/testimonials");
  }

  // Only author or admin can delete
  const isAuthor = testimonial.author.equals(req.user._id);
  const isAdmin = req.user.role === "admin";

  if (!isAuthor && !isAdmin) {
    req.flash("error", "You are not authorized to delete this testimonial.");
    return res.redirect("/testimonials");
  }

  await Testimonial.findByIdAndDelete(id);
  req.flash("success", "Testimonial deleted.");
  res.redirect("/testimonials");
};
