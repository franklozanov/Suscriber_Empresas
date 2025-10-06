import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = 'onboarding@resend.dev';
const APP_NAME = 'Sistema de Suscripciones';
const APP_URL = process.env.REPLIT_DEV_DOMAIN 
  ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
  : 'http://localhost:5000';

export async function sendVerificationEmail(email: string, token: string, username: string) {
  const verificationUrl = `${APP_URL}/verify-email?token=${token}`;

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `${APP_NAME} - Verifica tu cuenta`,
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verificación de Cuenta</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .container {
              background-color: #f9fafb;
              border-radius: 8px;
              padding: 40px;
              margin: 20px 0;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
            }
            .header h1 {
              color: #1f2937;
              margin: 0;
              font-size: 24px;
            }
            .content {
              background-color: white;
              border-radius: 6px;
              padding: 30px;
              box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            }
            .button {
              display: inline-block;
              background-color: #2563eb;
              color: white;
              text-decoration: none;
              padding: 12px 32px;
              border-radius: 6px;
              margin: 20px 0;
              font-weight: 600;
            }
            .button:hover {
              background-color: #1d4ed8;
            }
            .footer {
              margin-top: 30px;
              text-align: center;
              color: #6b7280;
              font-size: 14px;
            }
            .footer a {
              color: #2563eb;
              text-decoration: none;
            }
            .warning {
              background-color: #fef3c7;
              border-left: 4px solid #f59e0b;
              padding: 12px;
              margin: 20px 0;
              border-radius: 4px;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${APP_NAME}</h1>
            </div>
            <div class="content">
              <h2>¡Bienvenido, ${username}!</h2>
              <p>Gracias por registrarte en ${APP_NAME}. Para completar tu registro y activar tu cuenta, necesitamos verificar tu dirección de email.</p>
              
              <p>Haz clic en el siguiente botón para verificar tu cuenta:</p>
              
              <div style="text-align: center;">
                <a href="${verificationUrl}" class="button">Verificar mi cuenta</a>
              </div>
              
              <p>O copia y pega este enlace en tu navegador:</p>
              <p style="word-break: break-all; color: #2563eb; font-size: 14px;">${verificationUrl}</p>
              
              <div class="warning">
                <strong>Nota importante:</strong> Este enlace expirará en 24 horas por seguridad.
              </div>
              
              <p>Si no has creado una cuenta en ${APP_NAME}, puedes ignorar este correo.</p>
            </div>
            <div class="footer">
              <p>Este es un correo automático, por favor no respondas a este mensaje.</p>
              <p>&copy; ${new Date().getFullYear()} ${APP_NAME}. Todos los derechos reservados.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error('Error sending verification email:', error);
      throw new Error('Failed to send verification email');
    }

    console.log('Verification email sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendVerificationEmail:', error);
    throw error;
  }
}

export async function sendPasswordResetEmail(email: string, token: string, username: string) {
  const resetUrl = `${APP_URL}/reset-password?token=${token}`;

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `${APP_NAME} - Recuperación de Contraseña`,
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Recuperación de Contraseña</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .container {
              background-color: #f9fafb;
              border-radius: 8px;
              padding: 40px;
              margin: 20px 0;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
            }
            .header h1 {
              color: #1f2937;
              margin: 0;
              font-size: 24px;
            }
            .content {
              background-color: white;
              border-radius: 6px;
              padding: 30px;
              box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            }
            .button {
              display: inline-block;
              background-color: #dc2626;
              color: white;
              text-decoration: none;
              padding: 12px 32px;
              border-radius: 6px;
              margin: 20px 0;
              font-weight: 600;
            }
            .button:hover {
              background-color: #b91c1c;
            }
            .footer {
              margin-top: 30px;
              text-align: center;
              color: #6b7280;
              font-size: 14px;
            }
            .warning {
              background-color: #fee2e2;
              border-left: 4px solid #dc2626;
              padding: 12px;
              margin: 20px 0;
              border-radius: 4px;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${APP_NAME}</h1>
            </div>
            <div class="content">
              <h2>Hola, ${username}</h2>
              <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta.</p>
              
              <p>Haz clic en el siguiente botón para crear una nueva contraseña:</p>
              
              <div style="text-align: center;">
                <a href="${resetUrl}" class="button">Restablecer Contraseña</a>
              </div>
              
              <p>O copia y pega este enlace en tu navegador:</p>
              <p style="word-break: break-all; color: #dc2626; font-size: 14px;">${resetUrl}</p>
              
              <div class="warning">
                <strong>Importante:</strong> Este enlace expirará en 1 hora por seguridad. Si no solicitaste este cambio, ignora este correo y tu contraseña permanecerá sin cambios.
              </div>
            </div>
            <div class="footer">
              <p>Este es un correo automático, por favor no respondas a este mensaje.</p>
              <p>&copy; ${new Date().getFullYear()} ${APP_NAME}. Todos los derechos reservados.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error('Error sending password reset email:', error);
      throw new Error('Failed to send password reset email');
    }

    console.log('Password reset email sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendPasswordResetEmail:', error);
    throw error;
  }
}

export async function sendWelcomeEmail(email: string, username: string) {
  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `¡Bienvenido a ${APP_NAME}!`,
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Bienvenida</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .container {
              background-color: #f9fafb;
              border-radius: 8px;
              padding: 40px;
              margin: 20px 0;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
            }
            .header h1 {
              color: #1f2937;
              margin: 0;
              font-size: 24px;
            }
            .content {
              background-color: white;
              border-radius: 6px;
              padding: 30px;
              box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            }
            .button {
              display: inline-block;
              background-color: #059669;
              color: white;
              text-decoration: none;
              padding: 12px 32px;
              border-radius: 6px;
              margin: 20px 0;
              font-weight: 600;
            }
            .button:hover {
              background-color: #047857;
            }
            .footer {
              margin-top: 30px;
              text-align: center;
              color: #6b7280;
              font-size: 14px;
            }
            .features {
              background-color: #f9fafb;
              padding: 20px;
              border-radius: 6px;
              margin: 20px 0;
            }
            .features ul {
              margin: 10px 0;
              padding-left: 20px;
            }
            .features li {
              margin: 8px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 ¡Cuenta Verificada!</h1>
            </div>
            <div class="content">
              <h2>¡Hola, ${username}!</h2>
              <p>Tu cuenta ha sido verificada exitosamente. Ahora puedes disfrutar de todos los beneficios de ${APP_NAME}.</p>
              
              <div class="features">
                <h3>¿Qué puedes hacer ahora?</h3>
                <ul>
                  <li>✅ Explorar y suscribirte a nuestros servicios</li>
                  <li>✅ Gestionar tus suscripciones activas</li>
                  <li>✅ Realizar pagos de cuotas</li>
                  <li>✅ Ver tu historial de pagos</li>
                  <li>✅ Actualizar tus métodos de pago</li>
                </ul>
              </div>
              
              <div style="text-align: center;">
                <a href="${APP_URL}" class="button">Explorar Servicios</a>
              </div>
              
              <p style="margin-top: 30px;">Si tienes alguna pregunta, no dudes en contactarnos. ¡Estamos aquí para ayudarte!</p>
            </div>
            <div class="footer">
              <p>Este es un correo automático, por favor no respondas a este mensaje.</p>
              <p>&copy; ${new Date().getFullYear()} ${APP_NAME}. Todos los derechos reservados.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error('Error sending welcome email:', error);
      throw new Error('Failed to send welcome email');
    }

    console.log('Welcome email sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendWelcomeEmail:', error);
    throw error;
  }
}

export async function sendPaymentReminderEmail(
  email: string,
  username: string,
  serviceName: string,
  nextPaymentDate: string,
  cutoffDate: string,
  amount: string,
  subscriptionId: string
) {
  const paymentUrl = `${APP_URL}/payment/${subscriptionId}`;
  
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('es-CO', {
      timeZone: 'America/Bogota',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(date);
  };

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `${APP_NAME} - Recordatorio de Pago Próximo`,
      html: `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Recordatorio de Pago</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .container {
              background-color: #f9fafb;
              border-radius: 8px;
              padding: 40px;
              margin: 20px 0;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
            }
            .header h1 {
              color: #1f2937;
              margin: 0;
              font-size: 24px;
            }
            .content {
              background-color: white;
              border-radius: 6px;
              padding: 30px;
              box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            }
            .button {
              display: inline-block;
              background-color: #2563eb;
              color: white;
              text-decoration: none;
              padding: 12px 32px;
              border-radius: 6px;
              margin: 20px 0;
              font-weight: 600;
            }
            .button:hover {
              background-color: #1d4ed8;
            }
            .footer {
              margin-top: 30px;
              text-align: center;
              color: #6b7280;
              font-size: 14px;
            }
            .payment-details {
              background-color: #f0f9ff;
              border-left: 4px solid #2563eb;
              padding: 20px;
              margin: 20px 0;
              border-radius: 4px;
            }
            .payment-details .row {
              display: flex;
              justify-content: space-between;
              margin: 10px 0;
              padding: 8px 0;
              border-bottom: 1px solid #e5e7eb;
            }
            .payment-details .row:last-child {
              border-bottom: none;
            }
            .payment-details .label {
              font-weight: 500;
              color: #6b7280;
            }
            .payment-details .value {
              font-weight: 600;
              color: #1f2937;
            }
            .amount {
              font-size: 24px;
              color: #2563eb;
              font-weight: bold;
            }
            .warning {
              background-color: #fef3c7;
              border-left: 4px solid #f59e0b;
              padding: 12px;
              margin: 20px 0;
              border-radius: 4px;
              font-size: 14px;
            }
            .critical {
              background-color: #fee2e2;
              border-left: 4px solid #dc2626;
              padding: 12px;
              margin: 20px 0;
              border-radius: 4px;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>💳 Recordatorio de Pago</h1>
            </div>
            <div class="content">
              <h2>Hola, ${username}</h2>
              <p>Te recordamos que tienes un pago próximo para tu suscripción.</p>
              
              <div class="payment-details">
                <div class="row">
                  <span class="label">Servicio:</span>
                  <span class="value">${serviceName}</span>
                </div>
                <div class="row">
                  <span class="label">Fecha de Pago:</span>
                  <span class="value" style="color: #059669;">${formatDate(nextPaymentDate)}</span>
                </div>
                <div class="row">
                  <span class="label">Fecha de Corte:</span>
                  <span class="value" style="color: #dc2626;">${formatDate(cutoffDate)}</span>
                </div>
                <div class="row">
                  <span class="label">Monto:</span>
                  <span class="amount">${amount}</span>
                </div>
              </div>
              
              <div class="warning">
                <strong>⚠️ Importante:</strong> Recuerda realizar tu pago antes de la fecha de corte para evitar la suspensión del servicio.
              </div>
              
              <div style="text-align: center;">
                <a href="${paymentUrl}" class="button">Realizar Pago Ahora</a>
              </div>
              
              <p>O copia y pega este enlace en tu navegador:</p>
              <p style="word-break: break-all; color: #2563eb; font-size: 14px;">${paymentUrl}</p>
              
              <p style="margin-top: 30px;">Si ya realizaste el pago, puedes ignorar este mensaje. El sistema puede tomar unos minutos en actualizar el estado de tu pago.</p>
            </div>
            <div class="footer">
              <p>Este es un correo automático, por favor no respondas a este mensaje.</p>
              <p>&copy; ${new Date().getFullYear()} ${APP_NAME}. Todos los derechos reservados.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (error) {
      console.error('Error sending payment reminder email:', error);
      throw new Error('Failed to send payment reminder email');
    }

    console.log('Payment reminder email sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in sendPaymentReminderEmail:', error);
    throw error;
  }
}
