import * as React from 'react';
import {
  Body,
  Container,
  Column,
  Head,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
  Tailwind,
} from '@react-email/components';
import type { Locale } from '@/i18n.config';
import { myData } from '@/lib/constants/constants';
import { skills } from '@/lib/constants/skills';

const SITE_URL = 'https://www.rystam.com';

interface ConfirmationEmailProps {
  lang: Locale;
  wording: string; // page.contact.reply.message, parts separated by |
}

/**
 * Sent to an address nobody has verified, so it must never contain anything
 * the visitor typed (name, message...): that would let bots send their own text.
 */
export function ConfirmationEmail({ lang, wording }: ConfirmationEmailProps) {
  const [
    preview,
    hello,
    reply,
    , // "You wrote": unused, the message is not repeated
    skillsIntro,
    quickLinks,
    portfolio,
    resume,
    goodDay,
  ] = wording.split('|').map((part) => part.trim());

  const resumeUrl = `${SITE_URL}${myData.resumePath(lang)}`;
  const socialLinks = [
    { href: myData.linkedInUrl, icon: 'linkedin', label: 'LinkedIn' },
    { href: myData.githubUrl, icon: 'github', label: 'GitHub' },
    { href: SITE_URL, icon: 'portfolio', label: portfolio },
  ];
  const cards = [
    { href: SITE_URL, image: 'thumbnail-portfolio', label: portfolio },
    { href: resumeUrl, image: 'thumbnail-resume', label: resume },
  ];

  return (
    <Html lang={lang}>
      <Head />
      <Preview>{`${preview} rystam.com`}</Preview>
      <Tailwind>
        <Body className='bg-white my-auto mx-auto font-sans px-2'>
          <Container className='border border-solid border-[#e8e5e3] rounded-xl my-[20px] mx-auto p-[20px] max-w-[600px]'>
            <Section>
              <Row>
                <Column align='left'>
                  <span className='text-2xl text-[#e8e5e3]'>RZ</span>
                </Column>
                <Column align='right'>
                  {socialLinks.map(({ href, icon, label }) => (
                    <Link
                      key={icon}
                      href={href}
                      className='ml-1 border-solid border border-[#e8e5e3] rounded-full text-center inline-block p-2.5 text-[#a09b96]'
                    >
                      <Img
                        src={`${SITE_URL}/images/${icon}.png`}
                        width='18'
                        height='18'
                        alt={label}
                        className='mx-auto'
                      />
                    </Link>
                  ))}
                </Column>
              </Row>
            </Section>
            <Section className='px-[20px]'>
              <Text>{hello},</Text>
              <Text>{reply}</Text>
              <Text className='mt-8'>{skillsIntro} ✨</Text>
              <ul className='text-blue-500 columns-2 max-w-xs mx-auto font-mono'>
                {skills.map(({ label }) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
              <Text>🔍 {quickLinks}</Text>
              <Row>
                {cards.map(({ href, image, label }) => (
                  <Column key={image} align='center'>
                    <Link href={href}>
                      {label}
                      <Img
                        src={`${SITE_URL}/images/${image}.webp`}
                        width='120'
                        height='120'
                        alt={label}
                        className='border border-solid border-[#e8e5e3] rounded-xl p-2 mt-2'
                      />
                    </Link>
                  </Column>
                ))}
              </Row>
              <Text>{goodDay} ☀️,</Text>
              <Text>{myData.name}</Text>
            </Section>
          </Container>
          <Text className='text-center text-[#a09b96] leading-8'>
            {[...socialLinks, { href: resumeUrl, icon: 'resume', label: resume }].map(
              ({ href, icon, label }, index) => (
                <React.Fragment key={icon}>
                  {index > 0 && ' | '}
                  <Link href={href} className='text-[#a09b96]'>
                    {label}
                  </Link>
                </React.Fragment>
              )
            )}
            <br />
            &copy; {new Date().getFullYear()} www.rystam.com
          </Text>
        </Body>
      </Tailwind>
    </Html>
  );
}
