import { PrismaAdapter } from "@auth/prisma-adapter";
import { type DefaultSession, type NextAuthConfig } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials"
import { db } from "~/server/db";
import bcrypt from "bcryptjs"
/**
 * Module augmentation for `next-auth` types. Allows us to add custom properties to the `session`
 * object and keep type safety.
 *
 * @see https://next-auth.js.org/getting-started/typescript#module-augmentation
 */
declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      // ...other properties
      // role: UserRole;
    } & DefaultSession["user"];
  }

  // interface User {
  //   // ...other properties
  //   // role: UserRole;
  // }
}

/**
 * Options for NextAuth.js used to configure adapters, providers, callbacks, etc.
 *
 * @see https://next-auth.js.org/configuration/options
 */
export const authConfig = {
  providers: [
    CredentialsProvider({
      credentials : {
        email : {label : "Email" , type : "email"},
        password : {label : "Password" , type : "password"}
      },
      async authorize(credentials) {
        const userEmail = credentials?.email as string;
        const pass = credentials?.password as string;

        if(!userEmail || !pass)
          return null;

        const UserData = await db.user.findUnique({where : {email : userEmail}})
        if(!UserData) return null;
        if(!UserData.hashedPassword) return null;

        const verifiedUser = await bcrypt.compare(pass , UserData.hashedPassword)
        if(!verifiedUser) return null
        
        return UserData

      }

    })
  ],
  adapter: PrismaAdapter(db),
  session : {strategy : "jwt"}, // as the session expects session in other form so we set it as jwt 
  callbacks: {
    session: ({ session, token }) => ({
      ...session,
      user: {
        ...session.user,
        id: token.sub ?? "",
      
      },
    }),
    jwt : ({token , user}) => {
      if(user) token.sub = user.id
      return token
    }
  },
} satisfies NextAuthConfig;
