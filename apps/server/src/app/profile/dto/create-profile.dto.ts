import {
  profileAnswersSchema,
  type CreateProfileRequest,
  type ProfileAnswerInputs,
} from '@agent-app/contracts';
import { Transform } from 'class-transformer';
import { IsObject, ValidateBy } from 'class-validator';

function IsProfileAnswers(): PropertyDecorator {
  return ValidateBy({
    name: 'isProfileAnswers',
    validator: {
      validate: (value) => profileAnswersSchema.safeParse(value).success,
      defaultMessage: () => 'answers do not match the profile fields',
    },
  });
}

const parseAnswers = ({ value }: { value: unknown }) => {
  const parsed = profileAnswersSchema.safeParse(value);
  return parsed.success ? parsed.data : value;
};

export class CreateProfileDto implements CreateProfileRequest {
  @Transform(parseAnswers)
  @IsObject()
  @IsProfileAnswers()
  answers: ProfileAnswerInputs;
}
