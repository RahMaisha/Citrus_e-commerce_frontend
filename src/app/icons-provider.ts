import {EnvironmentProviders, importProvidersFrom} from '@angular/core';
import {
  // Navigation
  LeftOutline,
  RightOutline,
  MenuOutline,
  ArrowLeftOutline,
  ArrowRightOutline,

  // Search & User
  SearchOutline,
  UserOutline,

  // Shopping
  ShoppingCartOutline,
  DeleteOutline,

  // Ratings & Feedback
  StarOutline,
  StarFill,
  HeartOutline,
  HeartFill,

  // Actions
  PlusOutline,
  MinusOutline,
  LockOutline,
  CloseOutline,

  // Status / Info
  CheckCircleOutline,
  CheckCircleFill,
  CloseCircleOutline,
  CloseCircleFill,
  InfoCircleOutline,
  InfoCircleFill,
  SafetyCertificateOutline,
  EnvironmentOutline,

  // Payment / Delivery
  WalletOutline,
  CarOutline,
  ReloadOutline,

  // Contact / Communication
  PhoneOutline,
  MailOutline,
  CustomerServiceOutline,
  MessageFill,

  // Social
  FacebookFill,
  InstagramOutline,
  TwitterOutline,
  YoutubeFill,
  XOutline,
  PinterestFill,
  LinkedinFill,
  TikTokOutline,

  // App stores
  AppleFill,
  AndroidFill,

  // About / People pages
  GlobalOutline,
  TrophyOutline,
  ScissorOutline,
  GiftOutline,
  TeamOutline,
  SolutionOutline,
  BankOutline,
  SmileOutline,
  TagOutline,
} from '@ant-design/icons-angular/icons';
import {NzIconModule} from 'ng-zorro-antd/icon';


export function provideNzIcons(): EnvironmentProviders {
  return importProvidersFrom(
    NzIconModule.forRoot([
      // Navigation
      LeftOutline,
      RightOutline,
      MenuOutline,
      ArrowLeftOutline,
      ArrowRightOutline,

      // Search & User
      SearchOutline,
      UserOutline,

      // Shopping
      ShoppingCartOutline,
      DeleteOutline,

      // Ratings
      StarOutline,
      StarFill,
      HeartOutline,
      HeartFill,

      // Actions
      PlusOutline,
      MinusOutline,
      LockOutline,
      CloseOutline,

      // Status
      CheckCircleOutline,
      CheckCircleFill,
      CloseCircleOutline,
      CloseCircleFill,
      InfoCircleOutline,
      InfoCircleFill,
      SafetyCertificateOutline,
      EnvironmentOutline,

      // Payment / Delivery
      WalletOutline,
      CarOutline,
      ReloadOutline,

      // Contact / Communication
      PhoneOutline,
      MailOutline,
      CustomerServiceOutline,
      MessageFill,

      // Social
      FacebookFill,
      InstagramOutline,
      TwitterOutline,
      YoutubeFill,
      XOutline,
      PinterestFill,
      LinkedinFill,
      TikTokOutline,

      // App stores
      AppleFill,
      AndroidFill,

      // About / People pages
      GlobalOutline,
      TrophyOutline,
      ScissorOutline,
      GiftOutline,
      TeamOutline,
      SolutionOutline,
      BankOutline,
      SmileOutline,
      TagOutline,
    ])
  );
}
