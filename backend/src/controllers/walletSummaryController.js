
import {
  getWalletSummary,
} from "../services/walletSummaryService.js";

// Get wallet dashboard summary
export const getWalletSummaryController = async (
  req,
  res,
  next
) => {
  try {
    const result = await getWalletSummary(req.user._id);

    return res.status(200).json({
      success: true,
      message: "Wallet summary retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
