import argon2 from 'argon2';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateRefreshToken, hashToken, signAccessToken } from '../utils/tokens.js';
import { userModel } from '../schema/user.schema.js';
import { refreshTokenModel } from '../schema/refreshToken.schema.js';

const REFRESH_COOKIE_NAME = 'refreshToken';

function refreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  };
}

async function issueSession(res, user) {
  const accessToken = signAccessToken(user);
  const rawRefresh = generateRefreshToken();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await refreshTokenModel.create({
    userId: user._id,
    tokenHash: hashToken(rawRefresh),
    expiresAt,
  });

  res.cookie(REFRESH_COOKIE_NAME, rawRefresh, refreshCookieOptions());
  return accessToken;
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const passwordHash = await argon2.hash(password);
  const user = await userModel.create({ name, email, passwordHash });

  res.status(201).json({ data: user });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await userModel.findByEmail(email);

  if (!user || !(await argon2.verify(user.passwordHash, password))) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const accessToken = await issueSession(res, user);

  res.status(200).json({
    data: {
      accessToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawRefresh) {
    throw new AppError('Refresh token missing', 401, 'UNAUTHORIZED');
  }

  const stored = await refreshTokenModel.findByTokenHash(hashToken(rawRefresh));
  if (!stored) {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  // Reuse detection: if an already-revoked token is replayed, revoke all user sessions
  if (stored.revoked) {
    await refreshTokenModel.revokeAllForUser(stored.userId);
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    throw new AppError('Refresh token reuse detected. Session revoked.', 401, 'TOKEN_REUSE_DETECTED');
  }

  if (stored.expiresAt <= new Date()) {
    throw new AppError('Refresh token expired', 401, 'REFRESH_TOKEN_EXPIRED');
  }

  const user = await userModel.findById(stored.userId);
  if (!user) {
    throw new AppError('User no longer exists', 401, 'UNAUTHORIZED');
  }

  await refreshTokenModel.revokeById(stored._id);
  const accessToken = await issueSession(res, user);

  res.status(200).json({ data: { accessToken } });
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
  if (rawRefresh) {
    const stored = await refreshTokenModel.findByTokenHash(hashToken(rawRefresh));
    if (stored && !stored.revoked) {
      await refreshTokenModel.revokeById(stored._id);
    }
  }

  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
  res.status(204).send();
});
