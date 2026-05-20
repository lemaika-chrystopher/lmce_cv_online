const nodemailer = require('nodemailer');

module.exports = async (req, res) => {
  // Configurer les en-têtes CORS pour les requêtes locales/de test
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  // Gérer la requête OPTIONS (CORS preflight)
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // N'autoriser que les requêtes POST
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  try {
    const { name, email, subject, message } = req.body;

    // Validation simple
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, error: 'Tous les champs sont obligatoires.' });
    }

    // Validation du format de l'e-mail
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, error: 'Adresse e-mail invalide.' });
    }

    console.log(`[Contact Form] Nouveau message de ${name} (${email}) - Sujet: ${subject}`);

    // Récupération des variables d'environnement
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_PASS; // Mot de passe d'application Google
    const resendApiKey = process.env.RESEND_API_KEY;
    const contactEmail = process.env.CONTACT_EMAIL || gmailUser;

    // 1. Mode Gmail SMTP (Recommandé pour un e-mail personnel Gmail)
    if (gmailUser && gmailPass) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailPass
        }
      });

      const mailOptions = {
        from: `"${name} (Contact CV)" <${gmailUser}>`,
        to: gmailUser,
        replyTo: email,
        subject: `[Contact Portfolio] ${subject}`,
        text: `Message reçu depuis votre site CV en ligne :\n\nNom: ${name}\nEmail: ${email}\nObjet: ${subject}\n\nMessage:\n${message}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
            <h2 style="color: #4f46e5; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">Nouveau message de votre CV en ligne</h2>
            <p><strong>Nom :</strong> ${name}</p>
            <p><strong>E-mail :</strong> <a href="mailto:${email}">${email}</a></p>
            <p><strong>Objet :</strong> ${subject}</p>
            <p style="margin-top: 20px; font-weight: bold;">Message :</p>
            <div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; white-space: pre-wrap; line-height: 1.5; color: #374151;">${message}</div>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
      console.log('E-mail envoyé avec succès via Gmail SMTP.');
      return res.status(200).json({ success: true, message: 'Message envoyé.' });
    }
    
    // 2. Mode Resend (Alternative)
    if (resendApiKey && contactEmail) {
      // Nous utilisons l'API fetch native pour éviter de surcharger les dépendances
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'portfolio@resend.dev', // Domaine par défaut pour le mode test Resend
          to: contactEmail,
          reply_to: email,
          subject: `[Contact Portfolio] ${subject}`,
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #4f46e5; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">Nouveau message de votre CV en ligne</h2>
              <p><strong>Nom :</strong> ${name}</p>
              <p><strong>E-mail :</strong> <a href="mailto:${email}">${email}</a></p>
              <p><strong>Objet :</strong> ${subject}</p>
              <p style="margin-top: 20px; font-weight: bold;">Message :</p>
              <div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; white-space: pre-wrap; line-height: 1.5; color: #374151;">${message}</div>
            </div>
          `
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur API Resend');
      }

      console.log('E-mail envoyé avec succès via Resend.');
      return res.status(200).json({ success: true, message: 'Message envoyé.' });
    }

    // 3. Mode Simulation (Logs uniquement, utile pour le test initial)
    console.log('⚠️ ALERTE : Aucune variable d\'environnement GMAIL (GMAIL_USER/GMAIL_PASS) ou RESEND (RESEND_API_KEY) n\'est configurée.');
    console.log(`Contenu du message :\n- Nom : ${name}\n- Email : ${email}\n- Objet : ${subject}\n- Message : ${message}`);
    
    return res.status(200).json({
      success: true,
      message: 'Message reçu avec succès. (Note: Configurez les variables d\'environnement sur Vercel pour recevoir ce message par e-mail. Actuellement visible dans vos logs Vercel).'
    });

  } catch (error) {
    console.error('Erreur du formulaire de contact:', error);
    return res.status(500).json({ success: false, error: 'Une erreur interne est survenue lors de l\'envoi. Veuillez réessayer plus tard.' });
  }
};
