import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = Router();

/**
 * POST /api/auth/register — Creator registration
 */
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required' });
        }

        const prisma = req.app.get('prisma');
        const existing = await prisma.creator.findUnique({ where: { email } });
        if (existing) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const creator = await prisma.creator.create({
            data: { name, email, passwordHash }
        });

        const token = jwt.sign(
            { id: creator.id, email: creator.email, role: 'creator' },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({
            token,
            user: { id: creator.id, name: creator.name, email: creator.email, role: 'creator' }
        });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * POST /api/auth/login — Creator login
 */
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const prisma = req.app.get('prisma');
        const creator = await prisma.creator.findUnique({ where: { email } });
        if (!creator) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const valid = await bcrypt.compare(password, creator.passwordHash);
        if (!valid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: creator.id, email: creator.email, role: 'creator' },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: { id: creator.id, name: creator.name, email: creator.email, role: 'creator' }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * POST /api/auth/join/:token — Contestant joins via unique invite token
 */
router.post('/join/:token', async (req, res) => {
    try {
        const { token: joinToken } = req.params;
        const prisma = req.app.get('prisma');

        const team = await prisma.team.findUnique({
            where: { joinToken },
            include: { contest: true }
        });

        if (!team) {
            return res.status(404).json({ error: 'Invalid or expired invite link' });
        }

        const jwtToken = jwt.sign(
            {
                id: team.id,
                teamName: team.name,
                contestId: team.contestId,
                contestName: team.contest.name,
                role: 'team'
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token: jwtToken,
            team: {
                id: team.id,
                name: team.name,
                contestId: team.contestId,
                contestName: team.contest.name,
                role: 'team'
            }
        });
    } catch (err) {
        console.error('Join error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
