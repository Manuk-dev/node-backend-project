import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';

import {createSubscriptionDates} from "../utils/createSubscriptionDates";
import { CORE } from './environments';
import { prisma } from './db';

passport.use(
  new GoogleStrategy(
    {
      clientID: CORE.GOOGLE_CLIENT_ID || '',
      clientSecret: CORE.GOOGLE_CLIENT_SECRET || '',
      callbackURL: CORE.GOOGLE_CALLBACK_URL,
      scope: ['profile', 'email'],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const existingUser = await prisma.user.findFirst({
          where: {
            OR: [
              { googleId: profile.id },
              { email: profile.emails?.[0]?.value }
            ]
          }
        });

        if (existingUser) {
          if (!existingUser.googleId) {
            const updatedUser = await prisma.user.update({
              where: {
                id: existingUser.id
              },
              data: {
                googleId: profile.id,
                provider: 'google'
              }
            })

            return done(null,updatedUser)
          }

          return done(null, existingUser);
        }

          const newUser = await prisma.$transaction(async (tx) => {

              const newUser = await prisma.user.create({
                  data: {
                      name: profile.name?.givenName || profile.displayName.split(' ')[0],
                      surname: profile.name?.familyName || profile.displayName.split(' ').slice(1).join(' '),
                      email: profile.emails?.[0]?.value || '',
                      phoneNumber: '',
                      googleId: profile.id,
                      provider: 'google',
                      isVerified: false
                  }
              });

              const freePackage = await tx.package.findFirst({
                  where: {
                      price: 0,
                  }
              })

              const {startDate, endDate} = createSubscriptionDates(freePackage.interval);

              await tx.subscription.create({
                  data: {
                      startDate,
                      endDate,
                      isActive: true,
                      userId: newUser.id,
                      packageId: freePackage.id,
                      contactLimit: freePackage.contactLimit,
                      documentLimit: freePackage.documentLimit
                  }
              });

              return newUser
          })

          return done(null, newUser);
      } catch (error) {
          return done(error as Error);
      }
    }
  )
);

passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id }
    });
    done(null, user);
  } catch (error) {
    done(error);
  }
});

export default passport;