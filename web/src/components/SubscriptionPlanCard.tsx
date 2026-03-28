'use client';

import React from 'react';
import { SubscriptionPlan } from '../types/subscription';

interface SubscriptionPlanCardProps {
  plan: SubscriptionPlan;
  billingCycle: 'monthly' | 'annual';
  isSelected?: boolean;
  onSelect?: (plan: SubscriptionPlan, billingCycle: 'monthly' | 'annual') => void;
  showTrialInfo?: boolean;
}

export function SubscriptionPlanCard({ 
  plan, 
  billingCycle, 
  isSelected = false,
  onSelect,
  showTrialInfo = false
}: SubscriptionPlanCardProps) {
  const price = plan.price[billingCycle];
  const annualSavings = billingCycle === 'annual' ? 
    Math.round(((plan.price.monthly * 12) - plan.price.annual) / (plan.price.monthly * 12) * 100) : 0;

  const handleSelect = () => {
    if (onSelect) {
      onSelect(plan, billingCycle);
    }
  };

  return (
    <div 
      className={`relative bg-white border-2 rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer ${
        isSelected 
          ? 'border-blue-500 ring-2 ring-blue-500 ring-opacity-20' 
          : 'border-gray-200 hover:border-gray-300'
      } ${plan.popular ? 'border-blue-500' : ''}`}
      onClick={handleSelect}
    >
      {plan.popular && (
        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
          <span className="bg-blue-500 text-white text-sm font-medium px-3 py-1 rounded-full">
            Most Popular
          </span>
        </div>
      )}

      <div className="text-center mb-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          {plan.displayName}
        </h3>
        <p className="text-gray-600 text-sm mb-4">
          {plan.description}
        </p>
        
        <div className="mb-2">
          <span className="text-4xl font-bold text-gray-900">
            ${price}
          </span>
          <span className="text-gray-600 ml-1">
            /{billingCycle === 'monthly' ? 'month' : 'year'}
          </span>
        </div>

        {billingCycle === 'annual' && annualSavings > 0 && (
          <div className="text-green-600 text-sm font-medium">
            Save {annualSavings}% annually
          </div>
        )}

        {showTrialInfo && plan.trialDays && (
          <div className="text-blue-600 text-sm font-medium mt-2">
            {plan.trialDays}-day free trial
          </div>
        )}
      </div>

      <ul className="space-y-3 mb-6">
        {plan.features.map((feature, index) => (
          <li key={index} className="flex items-start">
            <svg 
              className="w-5 h-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" 
              fill="currentColor" 
              viewBox="0 0 20 20"
            >
              <path 
                fillRule="evenodd" 
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                clipRule="evenodd" 
              />
            </svg>
            <span className="text-gray-700 text-sm">{feature}</span>
          </li>
        ))}
      </ul>

      <div className="text-center">
        <button
          className={`w-full py-3 px-4 rounded-lg font-semibold transition-colors duration-200 ${
            plan.popular
              ? 'bg-blue-500 text-white hover:bg-blue-600'
              : 'bg-gray-100 text-gray-900 hover:bg-gray-200 border border-gray-200'
          } ${isSelected ? 'ring-2 ring-blue-500 ring-opacity-50' : ''}`}
          onClick={handleSelect}
        >
          {price === 0 ? 'Start Free Trial' : 'Choose Plan'}
        </button>
      </div>

      {plan.supportLevel && (
        <div className="mt-4 text-center text-xs text-gray-500">
          {plan.supportLevel === 'basic' && '📧 Email Support'}
          {plan.supportLevel === 'priority' && '⚡ Priority Support'}
          {plan.supportLevel === 'premium' && '🎯 24/7 Premium Support'}
        </div>
      )}
    </div>
  );
}