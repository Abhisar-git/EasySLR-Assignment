"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

const SignInPage = () => {
	const router = useRouter();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [isLoading, setIsLoading] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError("");
		setIsLoading(true);

		// signIn comes directly from next-auth/react — NOT tRPC
		// redirect: false means we handle the redirect ourselves
		const result = await signIn("credentials", {
			email,
			password,
			redirect: false,
		});

		setIsLoading(false);

		if (result?.error) {
			setError("Invalid email or password");
		} else {
			router.push("/dashboard");
		}
	};

	return (
		<div className="flex flex-col justify-center items-center min-h-screen text-2xl">
			<div className="flex flex-col items-center border border-gray-400 rounded-xl w-2/5 p-6">
				<p className="p-4 font-bold text-2xl mb-4">Login</p>

				{/* Error message */}
				{error && (
					<p className="text-red-500 text-sm mb-4 font-medium">{error}</p>
				)}

				<form className="w-full flex flex-col gap-3" onSubmit={handleSubmit}>
					<input
						placeholder="Enter your Email here"
						className="w-full border border-gray-400 rounded-xl p-3 text-base"
						type="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						required
					/>
					<input
						placeholder="Enter your Password here"
						className="w-full border border-gray-400 rounded-xl p-3 text-base"
						type="password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						required
					/>

					<div className="flex justify-center mt-2">
						<button
							type="submit"
							disabled={isLoading}
							className="font-bold px-8 py-3 rounded-2xl text-white bg-green-400 hover:bg-green-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{isLoading ? "Signing in..." : "Login"}
						</button>
					</div>
				</form>

				<p className="text-sm mt-4 text-gray-500">
					Don&apos;t have an account?{" "}
					<a href="/auth/signup" className="text-green-500 hover:underline">
						Sign up
					</a>
				</p>
			</div>
		</div>
	);
};

export default SignInPage;
