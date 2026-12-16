
import Feedback from "../models/Feedback.js";

// Submit user feedback
export const submitFeedbackController = async (req, res, next) => {
  try {
    const { rating, comments } = req.body;

    const feedback = await Feedback.create({
      rating,
      comments: comments || "",
    });

    return res.status(201).json({
      success: true,
      message: "Thank you for your feedback!",
      data: {
        feedback: {
          rating: feedback.rating,
          comments: feedback.comments,
          createdAt: feedback.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
