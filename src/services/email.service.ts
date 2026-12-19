/**
 * Email Service - Handles all email communications
 * Uses Nodemailer with SMTP configuration
 */

import nodemailer from 'nodemailer';
import { config } from '../config';
import { logger } from '../config/logger';
import { IEmailOptions } from '../interfaces';

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.port === 465,
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
    });
  }

  /**
   * Send a generic email
   */
  async send(options: IEmailOptions): Promise<void> {
    try {
      if (config.app.isDev) {
        // In development, log the email instead of sending
        logger.info('📧 Email (dev mode)', {
          to: options.to,
          subject: options.subject,
          preview: options.text?.substring(0, 100),
        });
        return;
      }

      await this.transporter.sendMail({
        from: `${config.app.name} <${config.email.from}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });

      logger.info(`Email sent to ${options.to}: ${options.subject}`);
    } catch (error) {
      logger.error('Failed to send email', { error, to: options.to });
      // Don't throw — email failures shouldn't break main flow
    }
  }

  /**
   * Send email verification
   */
  async sendVerificationEmail(email: string, name: string, token: string): Promise<void> {
    const verifyUrl = `${config.app.url}/api/auth/verify-email?token=${token}`;

    await this.send({
      to: email,
      subject: 'Verify your FinPay account',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a56db;">Welcome to FinPay, ${name}! 🎉</h2>
          <p>Please verify your email address to activate your account.</p>
          <a href="${verifyUrl}" style="background: #1a56db; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; display: inline-block; margin: 16px 0;">
            Verify Email Address
          </a>
          <p>Or copy this link: <a href="${verifyUrl}">${verifyUrl}</a></p>
          <p style="color: #666; font-size: 14px;">This link expires in 24 hours.</p>
          <hr style="border: 1px solid #eee;">
          <p style="color: #999; font-size: 12px;">If you didn't create a FinPay account, please ignore this email.</p>
        </div>
      `,
      text: `Welcome to FinPay! Please verify your email: ${verifyUrl}`,
    });
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(email: string, name: string, token: string): Promise<void> {
    const resetUrl = `${config.app.url}/reset-password?token=${token}`;

    await this.send({
      to: email,
      subject: 'Reset your FinPay password',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a56db;">Password Reset Request</h2>
          <p>Hello ${name}, we received a request to reset your password.</p>
          <a href="${resetUrl}" style="background: #dc2626; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; display: inline-block; margin: 16px 0;">
            Reset Password
          </a>
          <p>Or copy this link: <a href="${resetUrl}">${resetUrl}</a></p>
          <p style="color: #666; font-size: 14px;">This link expires in 1 hour. If you didn't request a reset, please ignore this.</p>
        </div>
      `,
      text: `Reset your password: ${resetUrl}`,
    });
  }

  /**
   * Send transaction notification email
   */
  async sendTransactionEmail(
    email: string,
    name: string,
    data: {
      type: string;
      amount: number;
      currency: string;
      referenceId: string;
      status: string;
    }
  ): Promise<void> {
    const isCredit = data.type === 'DEPOSIT' || data.type === 'RECEIVE';
    const color = isCredit ? '#16a34a' : '#dc2626';
    const icon = isCredit ? '💰' : '💸';

    await this.send({
      to: email,
      subject: `FinPay Transaction ${data.status} - ${data.referenceId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: ${color};">${icon} Transaction ${data.status}</h2>
          <p>Hello ${name},</p>
          <p>Your transaction has been processed:</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
            <tr style="background: #f9fafb;">
              <td style="padding: 12px; border: 1px solid #e5e7eb;">Reference ID</td>
              <td style="padding: 12px; border: 1px solid #e5e7eb;"><strong>${data.referenceId}</strong></td>
            </tr>
            <tr>
              <td style="padding: 12px; border: 1px solid #e5e7eb;">Type</td>
              <td style="padding: 12px; border: 1px solid #e5e7eb;">${data.type}</td>
            </tr>
            <tr style="background: #f9fafb;">
              <td style="padding: 12px; border: 1px solid #e5e7eb;">Amount</td>
              <td style="padding: 12px; border: 1px solid #e5e7eb; color: ${color}; font-weight: bold;">
                ${isCredit ? '+' : '-'}${data.currency} ${data.amount}
              </td>
            </tr>
            <tr>
              <td style="padding: 12px; border: 1px solid #e5e7eb;">Status</td>
              <td style="padding: 12px; border: 1px solid #e5e7eb;">${data.status}</td>
            </tr>
          </table>
          <p style="color: #666; font-size: 14px;">If you didn't initiate this transaction, contact support immediately.</p>
        </div>
      `,
    });
  }

  /**
   * Send OTP email
   */
  async sendOTPEmail(email: string, name: string, otp: string): Promise<void> {
    await this.send({
      to: email,
      subject: 'Your FinPay verification code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a56db;">Verification Code</h2>
          <p>Hello ${name}, your OTP is:</p>
          <div style="background: #f3f4f6; border-radius: 8px; padding: 24px; text-align: center; margin: 24px 0;">
            <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #1a56db;">${otp}</span>
          </div>
          <p style="color: #666; font-size: 14px;">This code expires in ${config.security.otpExpiryMinutes} minutes.</p>
        </div>
      `,
      text: `Your FinPay OTP is: ${otp}`,
    });
  }
}

export const emailService = new EmailService();
