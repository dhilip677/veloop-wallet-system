
import {
  getActivePayoutOptions,
} from "../services/payoutOptionService.js";

export const getPayoutOptions = async (req, res, next) => {
  try {
    const { method } = req.query;

    const allowedMethods = [
      "UPI",
      "PAYPAL",
      "AMAZON_GIFT_CARD",
      "GOOGLE_PLAY_GIFT_CARD",
    ];

    if (
      method &&
      !allowedMethods.includes(method.toUpperCase())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payout method.",
      });
    }

    const options = await getActivePayoutOptions(
      method ? method.toUpperCase() : null
    );

    return res.status(200).json({
      success: true,
      count: options.length,
      options,
    });
  } catch (error) {
    next(error);
  }
};
