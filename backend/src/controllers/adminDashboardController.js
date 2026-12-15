
import {
  getAdminDashboardStats,
} from "../services/adminDashboardService.js";

// Get admin dashboard statistics
export const getAdminDashboardController = async (
  req,
  res,
  next
) => {
  try {
    const statistics = await getAdminDashboardStats();

    return res.status(200).json({
      success: true,
      message: "Admin dashboard statistics retrieved successfully",
      data: {
        statistics,
      },
    });
  } catch (error) {
    next(error);
  }
};
