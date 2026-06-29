"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";

const SignupPage = () => {
	const router = useRouter();
	const [name, setName] = useState("");
	const [organization, setOrganization] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [verifyPassword, setVerifyPassword] = useState("");
	const [error, setError] = useState("");

	// tRPC mutation — calls the register procedure we wrote
	const registerMutation = api.user.register.useMutation({
		onSuccess: () => {
			// Account created → redirect to sign in
			router.push("/auth/signin");
		},
		onError: (err) => {
			// Display the error message from TRPCError
			setError(err.message);
		},
	});

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault(); // stop page refresh on submit
		setError("");
		registerMutation.mutate({ name, email, password, verifyPassword, organization });
	};

	return (
		<div className="flex flex-col justify-center items-center min-h-screen text-2xl">
			<div className="flex flex-col items-center border border-gray-400 rounded-xl w-2/5 p-6">
				<p className="p-4 font-bold text-2xl mb-4">Create Account</p>

				{/* Error message */}
				{error && (
					<p className="text-red-500 text-sm mb-4 font-medium">{error}</p>
				)}

				<form className="w-full flex flex-col gap-3" onSubmit={handleSubmit}>
					<input
						placeholder="Your full name"
						className="w-full border border-gray-400 rounded-xl p-3 text-base"
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						required
					/>
					<input
						placeholder="Workspace / Organization name"
						className="w-full border border-gray-400 rounded-xl p-3 text-base"
						type="text"
						value={organization}
						onChange={(e) => setOrganization(e.target.value)}
						required
					/>
					<input
						placeholder="Email address"
						className="w-full border border-gray-400 rounded-xl p-3 text-base"
						type="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						required
					/>
					<input
						placeholder="Password (min 8 characters)"
						className="w-full border border-gray-400 rounded-xl p-3 text-base"
						type="password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						required
					/>
					<input
						placeholder="Confirm password"
						className="w-full border border-gray-400 rounded-xl p-3 text-base"
						type="password"
						value={verifyPassword}
						onChange={(e) => setVerifyPassword(e.target.value)}
						required
					/>

					<div className="flex justify-center mt-2">
						<button
							type="submit"
							disabled={registerMutation.isPending}
							className="font-bold px-8 py-3 rounded-2xl text-white bg-green-400 hover:bg-green-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{registerMutation.isPending ? "Creating account..." : "Sign Up"}
						</button>
					</div>
				</form>

				<p className="text-sm mt-4 text-gray-500">
					Already have an account?{" "}
					<a href="/auth/signin" className="text-green-500 hover:underline">
						Sign in
					</a>
				</p>
			</div>
		</div>
	);
};

export default SignupPage;