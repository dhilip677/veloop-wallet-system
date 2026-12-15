
import User from "../models/User.js";

// Get logged-in user's profile
export const getProfileController = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select(
      "_id name email role isActive createdAt updatedAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile retrieved successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Update logged-in user's profile
export const updateProfileController = async (req, res, next) => {
  try {
    const { name } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          name,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select(
      "_id name email role isActive createdAt updatedAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};
