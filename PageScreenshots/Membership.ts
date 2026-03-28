import React, { useState, useEffect } from 'react';

// --- SVG Icons --- //
const CheckIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.052-.143z"
      clipRule="evenodd"
    />
  </svg>
);

const CalendarIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
    <svg
        className={className}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
    >
        <path
            fillRule="evenodd"
            d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c0-.414.336-.75.75-.75h10.5a.75.75 0 01.75.75v1.25a.75.75 0 01-.75.75H5.5a.75.75 0 01-.75-.75V7.5z"
            clipRule="evenodd"
        />
    </svg>
);


// --- Main App Component --- //
const App = () => {
  // --- State for Trial Period --- //
  // NOTE: In a real app, these dates would come from your backend.
  // We'll set a fixed trial period for this example (e.g., 90 days).
  const trialStartDate = new Date('2025-09-08T00:00:00Z');
  const trialEndDate = new Date(trialStartDate.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days trial
  const today = new Date();

  const [daysRemaining, setDaysRemaining] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const totalDuration = trialEndDate.getTime() - trialStartDate.getTime();
    const elapsedDuration = today.getTime() - trialStartDate.getTime();
    const remainingTime = trialEndDate.getTime() - today.getTime();

    const remainingDays = Math.max(0, Math.ceil(remainingTime / (1000 * 60 * 60 * 24)));
    setDaysRemaining(remainingDays);
    
    const progressPercentage = Math.min(100, Math.max(0, (elapsedDuration / totalDuration) * 100));
    setProgress(progressPercentage);
  }, []);

  const formattedEndDate = trialEndDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="bg-slate-50 min-h-screen font-sans text-gray-800 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl mx-auto space-y-8">
        
        {/* --- Current Trial Card --- */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200/80 p-6 md:p-8">
          <h2 className="text-2xl md:text-3xl font-semibold text-gray-900">Your 3-Month Free Trial</h2>
          <p className="mt-2 text-gray-600">You're currently enjoying our premium features for free. Don't miss out!</p>
          
          <div className="mt-6 bg-slate-50 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              Your trial ends on {formattedEndDate}
              <CalendarIcon className="w-5 h-5 text-gray-500" />
            </h3>
            <span className="text-sm font-medium text-indigo-600 bg-indigo-100 px-3 py-1 rounded-full">{daysRemaining} days remaining</span>
          </div>

          <div className="mt-4">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-indigo-500 h-2 rounded-full"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>

          <p className="mt-6 text-sm text-gray-600">
            After your trial ends, <strong className="font-semibold text-gray-800">you will lose access to your account</strong> until you upgrade to the Pro Plan. You will lose access to:
          </p>

          <ul className="mt-4 space-y-2 text-gray-700">
            <li className="flex items-center gap-3">
              <CheckIcon className="w-5 h-5 text-indigo-500" />
              <span>Post Unlimited Campaigns</span>
            </li>
            <li className="flex items-center gap-3">
              <CheckIcon className="w-5 h-5 text-indigo-500" />
              <span>See Advanced Campaign Insights</span>
            </li>
             <li className="flex items-center gap-3">
              <CheckIcon className="w-5 h-5 text-indigo-500" />
              <span>Unlimited Direct Messaging</span>
            </li>
            <li className="flex items-center gap-3">
              <CheckIcon className="w-5 h-5 text-indigo-500" />
              <span>And more...</span>
            </li>
          </ul>

          <button className="mt-8 w-full bg-indigo-500 text-white font-semibold py-3 px-6 rounded-lg shadow-sm hover:bg-indigo-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
            Upgrade to Pro & Keep Access
          </button>
        </div>

        {/* --- Available Plans Card --- */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200/80 p-6 md:p-8">
          <h2 className="text-2xl md:text-3xl font-semibold text-gray-900">Available Plans</h2>
          <p className="mt-2 text-gray-600">Choose a plan that works for you</p>
          
          <div className="mt-6 border border-gray-200/80 rounded-lg p-6">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Pro Plan</h3>
                <p className="mt-1 text-gray-600">For Scaling & Maximizing Partnerships</p>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                $99
                <span className="text-base font-normal text-gray-500">/ per month</span>
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-gray-700">
              <div className="flex items-center gap-3">
                <CheckIcon className="w-5 h-5 text-indigo-500" />
                <span>Post Unlimited Campaigns</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckIcon className="w-5 h-5 text-indigo-500" />
                <span>See Advanced Campaign Insights</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckIcon className="w-5 h-5 text-indigo-500" />
                <span>Unlimited Direct Messaging</span>
              </div>
               <div className="flex items-center gap-3">
                <CheckIcon className="w-5 h-5 text-indigo-500" />
                <span>Unlimited Network Requests</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckIcon className="w-5 h-5 text-indigo-500" />
                <span>Premium Badge & Profile Highlighting</span>
              </div>
            </div>
            
             <button className="mt-8 w-full bg-indigo-100 text-indigo-700 font-semibold py-3 px-6 rounded-lg hover:bg-indigo-200 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                Choose Plan
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
