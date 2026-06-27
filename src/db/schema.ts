import { pgTable, serial, text, real, integer, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: text('username').unique().notNull(),
  password: text('password').notNull(),
  role: text('role'),
  permissions: text('permissions').default('{}'),
});

export const invoices = pgTable('invoices', {
  id: serial('id').primaryKey(),
  company: text('company'),
  date: text('date'),
  deliveryDate: text('delivery_date'),
  clientName: text('client_name'),
  clientPhone: text('client_phone'),
  deliveryLocation: text('delivery_location'),
  items: text('items'),
  subtotal: real('subtotal'),
  shippingFee: real('shipping_fee'),
  advance: real('advance'),
  total: real('total'),
  remarks: text('remarks'),
  status: text('status').default('impayé'),
  paymentMethod: text('payment_method').default(''),
  deliveryPerson: text('delivery_person').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const quotes = pgTable('quotes', {
  id: serial('id').primaryKey(),
  company: text('company'),
  date: text('date'),
  deliveryDate: text('delivery_date'),
  clientName: text('client_name'),
  clientPhone: text('client_phone'),
  deliveryLocation: text('delivery_location'),
  items: text('items'),
  subtotal: real('subtotal'),
  shippingFee: real('shipping_fee'),
  advance: real('advance'),
  total: real('total'),
  remarks: text('remarks'),
  status: text('status').default('en attente'),
  nif: text('nif'),
  stat: text('stat'),
  rcs: text('rcs'),
  clientAddress: text('client_address'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const deliveryPersons = pgTable('delivery_persons', {
  id: serial('id').primaryKey(),
  name: text('name').unique().notNull(),
});

export const depenses = pgTable('depenses', {
  id: serial('id').primaryKey(),
  date: text('date'),
  motif: text('motif'),
  valeur: real('valeur'),
  nombre: integer('nombre'),
  createdAt: timestamp('created_at').defaultNow(),
});
