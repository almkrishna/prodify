import { getErrorMessage } from '../../../core/api/unwrap'

type FormStatusProps = {
  mutation: { isSuccess: boolean; isError: boolean; error: unknown }
  success: string
}

/** The outcome of a settings form, right next to its button. */
export function FormStatus({ mutation, success }: FormStatusProps) {
  if (mutation.isError) {
    return (
      <p className="form-error" role="alert">
        {getErrorMessage(mutation.error)}
      </p>
    )
  }
  return mutation.isSuccess ? (
    <p className="form-success" role="status">
      {success}
    </p>
  ) : null
}
