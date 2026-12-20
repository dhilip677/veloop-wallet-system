
import PayoutOption from "../models/PayoutOption.js";

export const getActivePayoutOptions = async (method = null) => {
  const filter = {
    active: true,
  };

  if (method) {
    filter.method = method;
  }

  const options = await PayoutOption.find(filter)
    .select(
      "method name currency payoutAmount requiredAmount active"
    )
    .sort({ method: 1, payoutAmount: 1 })
    .lean();

  return options;
};
