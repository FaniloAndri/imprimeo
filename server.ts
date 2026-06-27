import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import { eq, desc, and, lt } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import { users, invoices, quotes, deliveryPersons, depenses } from './src/db/schema.ts';

dotenv.config();

const upload = multer({ dest: 'uploads/' });

async function initDb() {
  // Insert default admin if not exists
  const adminList = await db.select().from(users).where(eq(users.username, 'Fanilo'));
  const admin = adminList[0];
  if (!admin) {
    const hashed = await bcrypt.hash('Abc123_++!', 10);
    await db.insert(users).values({ username: 'Fanilo', password: hashed, role: 'admin' });
  } else if (!admin.password.startsWith('$2a$') && !admin.password.startsWith('$2b$')) {
    const hashed = await bcrypt.hash(admin.password, 10);
    await db.update(users).set({ password: hashed }).where(eq(users.id, admin.id));
  }
}

const app = express();
app.use((req, res, next) => {
  fs.appendFileSync('req.log', 'REQ: ' + req.method + ' ' + req.url + '\n');
  next();
});
app.use(cors());
app.use(express.json());

// In-memory store for pending registrations
const pendingRegistrations = new Map<string, { code: string, user: any }>();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  }
});

app.post('/api/auth/register', async (req, res) => {
  const { username, password } = req.body;
  
  try {
    const existingUserList = await db.select().from(users).where(eq(users.username, username));
    if (existingUserList.length > 0) {
      return res.status(400).json({ success: false, message: "Ce nom d'utilisateur existe déjà" });
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    pendingRegistrations.set(username, { code, user: { username, password } });

    let emailSent = false;
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      await transporter.sendMail({
        from: process.env.GMAIL_USER,
        to: 'andriatianafanilo@gmail.com',
        subject: 'Nouveau compte GestioHub - Code de confirmation',
        text: `Un nouvel utilisateur (${username}) souhaite s'inscrire. Voici le code de confirmation : ${code}`,
      });
      emailSent = true;
    }

    res.json({ 
      success: true, 
      message: 'Code de confirmation envoyé',
      emailSent,
      demoCode: emailSent ? undefined : code 
    });
  } catch (error) {
    console.error('Erreur lors de l\'envoi du code:', error);
    res.status(500).json({ success: false, message: 'Erreur lors de l\'envoi du code' });
  }
});

app.post('/api/auth/verify', async (req, res) => {
  const { username, code } = req.body;
  const pending = pendingRegistrations.get(username);
  
  if (!pending) {
    return res.status(400).json({ success: false, message: 'Aucune inscription en cours pour cet utilisateur.' });
  }

  if (pending.code !== code) {
    return res.status(400).json({ success: false, message: 'Code incorrect.' });
  }

  const userToRegister = pending.user;
  pendingRegistrations.delete(username);
  
  try {
    const hashedPassword = await bcrypt.hash(userToRegister.password, 10);
    await db.insert(users).values({ username: userToRegister.username, password: hashedPassword, role: 'user' });
  } catch (err) {
    console.error('Erreur DB insert:', err);
    return res.status(500).json({ success: false, message: 'Erreur lors de la création du compte dans la base de données.' });
  }
  
  try {
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      await transporter.sendMail({
        from: process.env.GMAIL_USER,
        to: 'andriatianafanilo@gmail.com',
        subject: 'Nouvel utilisateur confirmé sur GestioHub',
        text: `Le compte ${username} a été validé avec succès.`,
      });
    }
  } catch (error) {
    console.error('Erreur notification succès:', error);
  }

  res.json({ success: true, message: 'Compte créé avec succès!' });
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  try {
    const userList = await db.select().from(users).where(eq(users.username, username));
    const user = userList[0];
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'Identifiants incorrects' });
    }

    const isMatch = user.password.startsWith('$2') 
      ? await bcrypt.compare(password, user.password)
      : user.password === password;

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Identifiants incorrects' });
    }

    if (!user.password.startsWith('$2')) {
      const hashed = await bcrypt.hash(password, 10);
      await db.update(users).set({ password: hashed }).where(eq(users.id, user.id));
    }

    let parsedPermissions = {};
    if (user.permissions) {
      try {
        parsedPermissions = JSON.parse(user.permissions);
      } catch (e) {
        console.error('Failed to parse permissions');
      }
    }

    res.json({ success: true, user: { username: user.username, role: user.role, permissions: parsedPermissions } });
  } catch (err) {
    console.error('Erreur DB login:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

app.post('/api/auth/change-password', async (req, res) => {
  const { username, oldPassword, newPassword } = req.body;
  try {
    const userList = await db.select().from(users).where(eq(users.username, username));
    const user = userList[0];
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'Ancien mot de passe incorrect' });
    }

    const isMatch = user.password.startsWith('$2') 
      ? await bcrypt.compare(oldPassword, user.password)
      : user.password === oldPassword;

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Ancien mot de passe incorrect' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await db.update(users).set({ password: hashedNewPassword }).where(eq(users.username, username));
    res.json({ success: true, message: 'Mot de passe modifié avec succès' });
  } catch (err) {
    console.error('Erreur DB update password:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la modification du mot de passe' });
  }
});

app.get('/api/users', async (req, res) => {
  try {
    const userList = await db.select({ id: users.id, username: users.username, role: users.role, permissions: users.permissions }).from(users);
    res.json({ success: true, users: userList });
  } catch (err) {
    console.error('Erreur get users:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

app.put('/api/users/:id', async (req, res) => {
  const { id } = req.params;
  const { permissions } = req.body;
  try {
    await db.update(users).set({ permissions: JSON.stringify(permissions) }).where(eq(users.id, parseInt(id)));
    res.json({ success: true, message: 'Permissions mises à jour' });
  } catch (err) {
    console.error('Erreur update permissions:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

app.put('/api/users/:id/permissions', async (req, res) => {
  const { id } = req.params;
  const { permissions } = req.body;
  try {
    await db.update(users).set({ permissions: JSON.stringify(permissions) }).where(eq(users.id, parseInt(id)));
    res.json({ success: true, message: 'Permissions mises à jour' });
  } catch (err) {
    console.error('Erreur update permissions:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

app.get('/api/depenses', async (req, res) => {
  try {
    const depensesList = await db.select().from(depenses).orderBy(desc(depenses.date));
    res.json({ success: true, depenses: depensesList });
  } catch (err) {
    console.error('Erreur get depenses:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la récupération des dépenses' });
  }
});

app.post('/api/depenses', async (req, res) => {
  const { date, motif, valeur, nombre } = req.body;
  try {
    const result = await db.insert(depenses).values({ date, motif, valeur, nombre: nombre || 1 }).returning({ id: depenses.id });
    res.json({ success: true, id: result[0].id });
  } catch (err) {
    console.error('Erreur insert depense:', err);
    res.status(500).json({ success: false, message: "Erreur lors de l'ajout de la dépense" });
  }
});

app.delete('/api/depenses/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.delete(depenses).where(eq(depenses.id, parseInt(id)));
    res.json({ success: true, message: 'Dépense supprimée' });
  } catch (err) {
    console.error('Erreur delete depense:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

app.post('/api/admin/change-password', async (req, res) => {
  const { targetUsername, newPassword } = req.body;
  try {
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await db.update(users).set({ password: hashedNewPassword }).where(eq(users.username, targetUsername));
    res.json({ success: true, message: 'Mot de passe mis à jour avec succès' });
  } catch (err) {
    console.error('Erreur DB admin update password:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

app.get('/api/factures', async (req, res) => {
  try {
    const todayISO = new Date().toISOString().split('T')[0];
    
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowISO = tomorrow.toISOString().split('T')[0];
    
    await db.update(invoices)
      .set({ deliveryDate: tomorrowISO })
      .where(and(eq(invoices.status, 'impayé'), lt(invoices.deliveryDate, todayISO)));

    const { company } = req.query;
    let invoicesList;
    if (company && typeof company === 'string') {
      invoicesList = await db.select().from(invoices).where(eq(invoices.company, company)).orderBy(desc(invoices.createdAt));
    } else {
      invoicesList = await db.select().from(invoices).orderBy(desc(invoices.createdAt));
    }
    res.json({ success: true, invoices: invoicesList });
  } catch (err) {
    console.error('Erreur get invoices:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

app.get('/api/delivery-persons', async (req, res) => {
  try {
    const personsList = await db.select().from(deliveryPersons);
    res.json({ success: true, persons: personsList });
  } catch (err) {
    console.error('Erreur get delivery persons:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

app.post('/api/delivery-persons', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Nom requis' });
    
    const result = await db.insert(deliveryPersons).values({ name }).returning({ id: deliveryPersons.id });
    res.json({ success: true, id: result[0].id.toString(), name });
  } catch (err: any) {
    console.error('Erreur create delivery person:', err);
    if (err.message && err.message.includes('unique constraint')) {
      return res.status(400).json({ success: false, message: 'Ce livreur existe déjà' });
    }
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

app.post('/api/factures', async (req, res) => {
  const {
    company, date, deliveryDate, clientName, clientPhone,
    deliveryLocation, items, subtotal, shippingFee, advance, total, remarks,
    status, paymentMethod, deliveryPerson
  } = req.body;

  try {
    const result = await db.insert(invoices).values({
      company: company || null, 
      date: date || null, 
      deliveryDate: deliveryDate || null, 
      clientName: clientName || null, 
      clientPhone: clientPhone || null,
      deliveryLocation: deliveryLocation || null, 
      items: typeof items === 'string' ? items : JSON.stringify(items || []), 
      subtotal: subtotal || 0, 
      shippingFee: shippingFee || 0, 
      advance: advance || 0, 
      total: total || 0, 
      remarks: remarks || null,
      status: status || 'impayé',
      paymentMethod: paymentMethod || '',
      deliveryPerson: deliveryPerson || ''
    }).returning({ id: invoices.id });
    
    res.json({ success: true, id: result[0].id.toString() });
  } catch (err) {
    console.error('Erreur create invoice:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la création de la facture' });
  }
});

app.put('/api/factures/:id', async (req, res) => {
  const {
    company, deliveryDate, clientName, clientPhone,
    deliveryLocation, items, subtotal, shippingFee, advance, total, remarks,
    status, paymentMethod, deliveryPerson
  } = req.body;
  const { id } = req.params;

  try {
    await db.update(invoices).set({
      company: company || null, 
      deliveryDate: deliveryDate || null, 
      clientName: clientName || null, 
      clientPhone: clientPhone || null,
      deliveryLocation: deliveryLocation || null, 
      items: typeof items === 'string' ? items : JSON.stringify(items || []), 
      subtotal: subtotal || 0, 
      shippingFee: shippingFee || 0, 
      advance: advance || 0, 
      total: total || 0, 
      remarks: remarks || null,
      status: status || 'impayé',
      paymentMethod: paymentMethod || '',
      deliveryPerson: deliveryPerson || ''
    }).where(eq(invoices.id, parseInt(id)));

    if (clientName) {
      await db.update(invoices).set({
        clientPhone: clientPhone || null,
        deliveryLocation: deliveryLocation || null,
      }).where(eq(invoices.clientName, clientName));
    }
    
    res.json({ success: true, message: 'Facture mise à jour avec succès' });
  } catch (err) {
    console.error('Erreur update invoice:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la modification de la facture' });
  }
});

app.delete('/api/factures/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.delete(invoices).where(eq(invoices.id, parseInt(id)));
    res.json({ success: true, message: 'Facture supprimée avec succès' });
  } catch (err) {
    console.error('Erreur delete invoice:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la suppression de la facture' });
  }
});

app.get('/api/quotes', async (req, res) => {
  try {
    const quotesList = await db.select().from(quotes).orderBy(desc(quotes.id));
    const parsed = quotesList.map((q: any) => ({ ...q, items: q.items ? JSON.parse(q.items) : [] }));
    res.json({ success: true, quotes: parsed });
  } catch (err) {
    console.error('Erreur get quotes:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la récupération des devis' });
  }
});

app.post('/api/quotes', async (req, res) => {
  try {
    const { company, date, deliveryDate, clientName, clientPhone, deliveryLocation, items, subtotal, shippingFee, advance, total, remarks, status, nif, stat, rcs, clientAddress } = req.body;
    
    const result = await db.insert(quotes).values({
      company, date, deliveryDate, clientName, clientPhone, deliveryLocation, 
      items: typeof items === 'string' ? items : JSON.stringify(items || []), 
      subtotal, shippingFee, advance, total, remarks, status: status || 'en attente', nif: nif || '', stat: stat || '', rcs: rcs || '', clientAddress: clientAddress || ''
    }).returning({ id: quotes.id });
    
    res.json({ success: true, id: result[0].id });
  } catch (err) {
    console.error('Erreur post quotes:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la création du devis' });
  }
});

app.put('/api/quotes/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const { company, date, deliveryDate, clientName, clientPhone, deliveryLocation, items, subtotal, shippingFee, advance, total, remarks, status, nif, stat, rcs, clientAddress } = req.body;
    
    await db.update(quotes).set({
      company, date, deliveryDate, clientName, clientPhone, deliveryLocation, 
      items: typeof items === 'string' ? items : JSON.stringify(items || []), 
      subtotal, shippingFee, advance, total, remarks, status: status || 'en attente', nif: nif || '', stat: stat || '', rcs: rcs || '', clientAddress: clientAddress || ''
    }).where(eq(quotes.id, parseInt(id)));
    
    res.json({ success: true });
  } catch (err) {
    console.error('Erreur put quotes:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la mise à jour du devis' });
  }
});

app.delete('/api/quotes/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.delete(quotes).where(eq(quotes.id, parseInt(id)));
    res.json({ success: true });
  } catch (err) {
    console.error('Erreur delete quotes:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la suppression du devis' });
  }
});

app.get('/api/backup/download', (req, res) => {
  res.status(400).json({ success: false, message: 'Backup non supporté sur Postgres' });
});

app.post('/api/backup/upload', upload.single('database'), async (req, res) => {
  const { password, username } = req.body;
  const file = (req as any).file;
  if (!file) return res.status(400).json({ success: false, message: 'No file uploaded' });
  
  if (!username || !password) {
    fs.unlinkSync(file.path);
    return res.status(400).json({ success: false, message: 'Missing credentials' });
  }

  try {
    const userList = await db.select().from(users).where(and(eq(users.username, username), eq(users.role, 'admin')));
    const user = userList[0];
    
    if (!user) {
      fs.unlinkSync(file.path);
      return res.status(401).json({ success: false, message: 'Non autorisé' });
    }

    const isMatch = user.password.startsWith('$2') 
      ? await bcrypt.compare(password, user.password)
      : password === user.password;

    if (!isMatch) {
      fs.unlinkSync(file.path);
      return res.status(401).json({ success: false, message: 'Mot de passe incorrect' });
    }

    fs.unlinkSync(file.path);
    res.status(400).json({ success: false, message: 'Restauration non supportée sur Postgres' });
  } catch (err: any) {
    console.error('Upload Error:', err);
    if (file && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

async function startServer() {
  await initDb();
  
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
