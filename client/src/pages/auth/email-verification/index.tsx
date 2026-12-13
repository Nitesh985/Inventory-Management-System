import React, { useEffect, useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Icon from "@/components/AppIcon";
import { useLocation, useNavigate } from "react-router-dom";
import api from "@/api/axiosApi";
import axios from "axios";

type VerificationResponse = {
  success?: boolean;
  message?: string;
  data?: {
    expiresAt?: string;
  };
};

type VerificationLocationState = {
  expiresAt?: string;
};

const getRequestErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }

    if (!error.response) {
      return "Unable to reach the server. Check your connection and try again.";
    }

    return fallback;
  }

  return error instanceof Error ? error.message : fallback;
};

const EmailVerification = () => {
  const location = useLocation();
  const [code, setCode] = useState("");
  const [expiresAt, setExpiresAt] = useState(() => {
    const state = location.state as VerificationLocationState | null;
    const timestamp = Date.parse(state?.expiresAt ?? "");
    return Number.isNaN(timestamp) ? 0 : timestamp;
  });
  const [now, setNow] = useState(Date.now());
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [sendCodeLoading, setSendCodeLoading] = useState(false);
  const [verifyCodeLoading, setVerifyCodeLoading] = useState(false);
  const navigate = useNavigate();
  const remainingSeconds = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const hasActiveCode = remainingSeconds > 0;

  useEffect(() => {
    if (!expiresAt) {
      return;
    }

    setNow(Date.now());
    const intervalId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, [expiresAt]);

  const sendVerifyCode = async () => {
    setErrorMessage("");
    setSuccessMessage("");
    setSendCodeLoading(true);

    try {
      const response = await api.post<VerificationResponse>("/users/send-verification-code");
      const newExpiry = Date.parse(response.data.data?.expiresAt ?? "");

      if (!response.data.success || Number.isNaN(newExpiry)) {
        setErrorMessage(response.data.message || "Could not send a verification code. Please try again.");
        return;
      }

      setCode("");
      setExpiresAt(newExpiry);
      setNow(Date.now());
      setSuccessMessage("A new verification code was sent to your email.");
    } catch (error) {
      setErrorMessage(getRequestErrorMessage(error, "Could not send a verification code. Please try again."));
    } finally {
      setSendCodeLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!hasActiveCode) {
      setErrorMessage("This verification code has expired. Request a new code to continue.");
      return;
    }

    if (code.length !== 6) {
      setErrorMessage("Enter the complete 6-digit verification code.");
      return;
    }

    setVerifyCodeLoading(true);
    try {
      const response = await api.post<VerificationResponse>("/users/verify-code", {
        inputCode: code,
      });

      if (response.data.success) {
        navigate("/inventory-management");
        return;
      }

      setErrorMessage(response.data.message || "We couldn't verify that code. Please try again.");
    } catch (error) {
      setErrorMessage(getRequestErrorMessage(error, "We couldn't verify that code. Please try again."));
    } finally {
      setVerifyCodeLoading(false);
    }
  };

  const formattedRemainingTime = `${Math.floor(remainingSeconds / 60)
    .toString()
    .padStart(2, "0")}:${(remainingSeconds % 60).toString().padStart(2, "0")}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="text-center space-y-4 animate-fade-in">
        <div className="relative inline-block mx-auto">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-300 rounded-full blur-2xl opacity-40 animate-pulse"></div>
          <div className="absolute inset-2 bg-gradient-to-r from-blue-300 to-blue-200 rounded-full blur-lg opacity-20"></div>
          <div className="relative w-16 h-16 bg-gradient-to-br from-blue-600 via-blue-600 to-blue-700 rounded-full flex items-center justify-center mx-auto shadow-2xl ring-4 ring-blue-200/50">
            <Icon name="Mail" size={32} className="text-white drop-shadow-lg" />
          </div>
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-black text-gray-900 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
            Verify Your Email
          </h3>
          <p className="text-sm text-gray-600 max-w-xs mx-auto font-medium leading-relaxed">
            We've sent a 6-digit verification code to your email address. Please
            enter it below.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          <Icon name="AlertCircle" size={18} className="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
          role="status"
        >
          <Icon name="CheckCircle" size={18} className="mt-0.5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="space-y-4 animate-fade-in-delay" style={{ animationDelay: "0.1s" }}>
        <div className="space-y-3">
          <label htmlFor="verification-code" className="block text-sm font-semibold text-gray-700">
            Verification Code
          </label>
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-300 rounded-lg opacity-0 group-focus-within:opacity-20 blur transition-opacity duration-300"></div>
            <Input
              id="verification-code"
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="relative text-center text-3xl tracking-[0.5em] font-mono font-bold py-4 px-4 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 focus:shadow-lg transition-all bg-white/80 hover:bg-white hover:border-gray-300"
              required
              disabled={!hasActiveCode || sendCodeLoading || verifyCodeLoading}
              autoFocus
              maxLength={6}
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-describedby="verification-code-status"
            />
          </div>
        </div>

        <div id="verification-code-status" className="text-center text-sm font-medium" aria-live="polite">
          {hasActiveCode ? (
            <p className="text-gray-600">
              Enter this code within{" "}
              <span className="font-bold text-blue-600 tabular-nums">{formattedRemainingTime}</span>
            </p>
          ) : (
            <p className="text-amber-700">
              {expiresAt
                ? "This code has expired. Request a new one to continue."
                : "Request a verification code to start the 1-minute timer."}
            </p>
          )}
        </div>

        <div className="flex justify-center pt-1">
          {!hasActiveCode && (
            <button
              type="button"
              className="text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline transition-all disabled:cursor-not-allowed disabled:opacity-60"
              onClick={sendVerifyCode}
              disabled={sendCodeLoading || verifyCodeLoading}
            >
              {sendCodeLoading ? "Sending code..." : "Send a verification code"}
            </button>
          )}
        </div>
      </div>

      <Button
        type="submit"
        fullWidth
        size="lg"
        disabled={code.length !== 6 || !hasActiveCode || verifyCodeLoading || sendCodeLoading}
        loading={verifyCodeLoading}
        className="py-3 text-base font-bold bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 text-white hover:from-blue-700 hover:via-blue-700 hover:to-blue-800 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-105 disabled:scale-100 disabled:opacity-60 disabled:shadow-md relative overflow-hidden group animate-fade-in-delay"
        style={{ animationDelay: "0.2s" }}
      >
        <span className="relative z-10 flex items-center justify-center">
          {verifyCodeLoading ? "Verifying..." : "Verify Account"}
        </span>
        <div className="absolute inset-0 bg-gradient-to-r from-blue-700 to-blue-800 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      </Button>

      <div className="text-center">
        {hasActiveCode ? (
          <p className="text-sm text-gray-600">
            Didn't receive the email? You can request another code after this one expires.
          </p>
        ) : null}
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in {
          animation: fadeIn 0.8s ease-out forwards;
        }

        .animate-fade-in-delay {
          animation: fadeIn 0.8s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </form>
  );
};

export default EmailVerification;
