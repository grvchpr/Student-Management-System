import { calculatePasswordStrength } from "../utils/validationSchemas";

const PasswordStrengthMeter = ({ password }) => {
  const strength = calculatePasswordStrength(password);

  if (!strength) return null;

  const { score, label, color } = strength;

  return (
    <div className="mt-2">
      <div className="flex gap-1 h-2" role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={5} aria-label="Password strength">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`flex-1 rounded ${i < score ? color : "bg-gray-200"}`}
          />
        ))}
      </div>
      <p className="text-xs mt-1 text-gray-600">Password strength: <span className="font-medium">{label}</span></p>
    </div>
  );
};

export default PasswordStrengthMeter;