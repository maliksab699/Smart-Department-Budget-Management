import React from 'react';
import { formatCurrency } from '../../utils/formatters';

const STATUS_COLORS = {
  HEALTHY: 'bg-emerald-500',
  ATTENTION: 'bg-yellow-500',
  WARNING: 'bg-amber-500',
  OVERSPENT: 'bg-red-500',
};

export const UtilizationGauge = ({
  spent = 0,
  allocated = 1,
  utilizationPercentage = 0,
  statusLevel = 'HEALTHY',
  showDetails = true,
}) => {
  const rawPercentage = Number(utilizationPercentage) || 0;
  const percentage = Math.min(rawPercentage, 100);
  const progressClass = STATUS_COLORS[statusLevel] || STATUS_COLORS.HEALTHY;

  return (
    <div className="w-full flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400 font-medium">Budget Utilization</span>
        <span className={`font-bold ${statusLevel === 'OVERSPENT' ? 'text-red-400' : 'text-slate-200'}`}>
          {rawPercentage}%
        </span>
      </div>

      {/* Progress Track */}
      <div className="w-full h-3 bg-slate-800/90 rounded-full overflow-hidden p-0.5 border border-slate-700/50 relative">
        <div
          className={`h-full rounded-full transition-all duration-500 ${progressClass}`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>

      {showDetails && (
        <div className="flex justify-between items-center text-[11px] text-slate-400 mt-0.5">
          <span>Spent: {formatCurrency(spent)}</span>
          <span>Max: {formatCurrency(allocated)}</span>
        </div>
      )}
    </div>
  );
};
